/* eslint-disable @n8n/community-nodes/no-restricted-imports -- tests only */
import { describe, it, expect } from 'vitest';
import type { IExecuteSingleFunctions, INodePropertyOptions, INodeProperties } from 'n8n-workflow';
import { CraftDocuments } from '../CraftDocuments/CraftDocuments.node';
import { CraftDailyNotes } from '../CraftDailyNotes/CraftDailyNotes.node';
import { uploadPreSend } from './uploadUi';

function execute(params: Record<string, unknown>, version = 2) {
	return {
		getNodeParameter: (name: string, fallback: unknown) => params[name] ?? fallback,
		getNode: () => ({ typeVersion: version }),
		helpers: {
			assertBinaryData: () => ({
				mimeType: params.mimeType ?? 'application/pdf',
				fileName: params.original,
			}),
			getBinaryDataBuffer: async () => Buffer.from('abc'),
		},
	} as unknown as IExecuteSingleFunctions;
}
describe('Attachment names', () => {
	it.each(['text/plain', 'text/plain; charset=utf-8'])(
		'uses an unparsed binary stream for %s files',
		async (mimeType) => {
			const r = await uploadPreSend.call(execute({ mimeType, original: 'note.txt' }), {
				url: '/upload',
				qs: { date: 'today', position: 'end' },
			});
			expect(r.headers?.['Content-Type']).toBe('application/octet-stream');
			expect(r.body).toEqual(Buffer.from('abc'));
			expect(r.qs).toEqual({ date: 'today', position: 'end', fileName: 'note.txt' });
		},
	);
	it.each(['image/png', 'video/mp4'])(
		'keeps %s uploads as media without an ignored name',
		async (mimeType) => {
			const r = await uploadPreSend.call(execute({ mimeType, fileName: 'ignored' }), {
				url: '/upload',
				qs: { position: 'after', siblingId: 'x' },
			});
			expect(r.headers?.['Content-Type']).toBe(mimeType);
			expect(r.qs).toEqual({ position: 'after', siblingId: 'x' });
		},
	);
	it.each([
		[' My file #1.pdf ', 'input.pdf', 'My file #1.pdf'],
		['', 'input.pdf', 'input.pdf'],
		['', '', undefined],
	])(
		'sends only available filenames in the query, keeping the binary and target (%#)',
		async (fileName, original, expected) => {
			const r = await uploadPreSend.call(execute({ fileName, original }), {
				url: '/upload',
				qs: { pageId: 'abc', position: 'end' },
			});
			expect(r.qs).toEqual({
				pageId: 'abc',
				position: 'end',
				...(expected ? { fileName: expected } : {}),
			});
			expect(r.body).toEqual(Buffer.from('abc'));
			expect(r.headers?.['Content-Type']).toBe('application/pdf');
		},
	);
});

const daily = new CraftDailyNotes().description;
const docs = new CraftDocuments().description;
for (const node of [docs, daily]) {
	const opField = node.properties.find(
		(p) => p.name === 'operation' && p.displayOptions?.show?.resource?.includes('block'),
	)!;
	for (const op of ['insert', 'move']) {
		describe(node.name + ' ' + op, () => {
			const action = (opField.options as INodePropertyOptions[]).find((p) => p.value === op)!;
			async function send(position: string, referenceBlockId: string, version = 2) {
				const hook = action.routing?.send?.preSend?.[0];
				if (!hook) throw new Error('Missing position handler');
				const ctx = execute(
					{
						targetPageId: { value: 'doc' },
						targetDate: 'tomorrow',
						positionType: position,
						referenceBlockId,
						markdownContent: 'Keep me',
						position: {
							positionValues: { position, referenceBlockId, pageId: 'doc', date: 'tomorrow' },
						},
					},
					version,
				);
				const request = await hook.call(ctx, {
					url: '/blocks',
					body: op === 'move' ? { blockIds: ['one'] } : {},
				});
				return request.body;
			}
			it.each(['before', 'after'])(
				'sends only a reference for %s, including saved v1 data',
				async (position) => {
					for (const v of [1, 2])
						expect(await send(position, 'other', v)).toEqual({
							position: { position, siblingId: 'other' },
							...(op === 'move'
								? { blockIds: ['one'] }
								: { blocks: [{ type: 'text', markdown: 'Keep me' }] }),
						});
				},
			);
			it.each(['start', 'end'])('ignores a stale sibling for %s', async (position) => {
				expect(await send(position, 'other')).toMatchObject({
					position: { position, ...(node === docs ? { pageId: 'doc' } : { date: 'tomorrow' }) },
				});
				expect(await send(position, 'other')).not.toHaveProperty('position.siblingId');
			});
			it('rejects empty reference targets and unknown positions before sending', async () => {
				await expect(send('after', '  ')).rejects.toThrow(/reference block/i);
				await expect(send('elsewhere', 'other')).rejects.toThrow(/choose.*position/i);
			});
		});
	}
}

describe('Choosing the insert location', () => {
	for (const [node, key] of [
		[docs, 'targetPageId'],
		[daily, 'targetDate'],
	] as const) {
		it(node.name + ' requires the parent only for start and end', () => {
			const parents = node.properties.filter((p) => p.name === key);
			expect(parents.length).toBeGreaterThan(0);
			for (const field of parents) {
				expect(field.displayOptions?.show?.positionType).toEqual(['start', 'end']);
				expect(field.required).toBe(true);
			}
			const sibling = node.properties.find((p) => p.name === 'referenceBlockId');
			expect(sibling?.displayOptions?.show?.positionType).toEqual(['before', 'after']);
			expect(sibling?.required).toBe(true);
		});
	}
});

describe('Daily Notes task state', () => {
	const field = daily.properties.find((p) => p.name === 'tasksToUpdate')!;
	it('offers the canonical value for new workflows', () => {
		const values = (field.options?.[0] as { values: INodeProperties[] }).values;
		expect(values.find((v) => v.name === 'state')?.options).toContainEqual(
			expect.objectContaining({ value: 'canceled' }),
		);
	});
	it('normalizes old and new states without touching the other updates', async () => {
		const hook = field.routing?.send?.preSend?.[0];
		if (!hook) throw new Error('Missing task update handler');
		const taskValues = [
			{ id: 'one', state: 'cancelled' },
			{ id: 'two', state: 'canceled', deadlineDate: 'tomorrow' },
			{ id: 'three', state: '', markdown: 'Changed' },
			{ id: 'four', state: 'done', scheduleDate: 'today' },
		];
		const r = await hook.call(execute({ tasksToUpdate: { taskValues } }), { url: '/tasks' });
		expect(r.body).toEqual({
			tasksToUpdate: [
				{ id: 'one', taskInfo: { state: 'canceled' } },
				{ id: 'two', taskInfo: { state: 'canceled', deadlineDate: 'tomorrow' } },
				{ id: 'three', markdown: 'Changed' },
				{ id: 'four', taskInfo: { state: 'done', scheduleDate: 'today' } },
			],
		});
	});
});
