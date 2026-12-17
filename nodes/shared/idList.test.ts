/* eslint-disable @n8n/community-nodes/no-restricted-imports -- vitest is a dev-only test dependency */
import { describe, expect, it } from 'vitest';
import { CraftDailyNotes } from '../CraftDailyNotes/CraftDailyNotes.node';
import { CraftDocuments } from '../CraftDocuments/CraftDocuments.node';

const daily = new CraftDailyNotes();
const documents = new CraftDocuments();
const first = '2a285f8e-1bef-40a4-b39b-29acecbbf1bb';
const second = '8FF4DD89-0782-4806-BD93-83D057B37841';

const routes = [
	[daily, 'block', 'delete', 'blockIds', 'blockIds'],
	[documents, 'block', 'delete', 'blockIds', 'blockIds'],
	[daily, 'block', 'move', 'blockIds', 'blockIds'],
	[documents, 'block', 'move', 'blockIds', 'blockIds'],
	[daily, 'collection', 'deleteItems', 'idsToDelete', 'idsToDelete'],
	[documents, 'collection', 'deleteItems', 'idsToDelete', 'idsToDelete'],
	[daily, 'task', 'delete', 'taskIds', 'idsToDelete'],
	[documents, 'collection', 'list', 'documentIds', 'documentIds'],
	[documents, 'search', 'searchAcrossDocuments', 'documentIds', 'documentIds'],
] as const;

for (const [node, resource, operation, parameter, key] of routes) {
	describe(`${node.description.name} ${resource} ${operation}`, () => {
		const field = node.description.properties.find(
			(p) =>
				p.name === parameter &&
				p.displayOptions?.show?.resource?.includes(resource) &&
				p.displayOptions.show.operation?.includes(operation),
		);
		const query = parameter === 'documentIds';

		/** Use the hook registered on the actual field, after n8n resolves the input expression. */
		async function send(value: unknown, collectionId: unknown = { value: 'collection' }) {
			const hook = field?.routing?.send?.preSend?.[0];
			if (!hook) throw new Error('Missing ID list hook');
			const context = {
				getNode: () => ({ name: 'Craft' }),
				getNodeParameter: (name: string) => {
					if (name === 'collectionId') return collectionId;
					expect(name).toBe(parameter);
					return value;
				},
			};
			const request = { url: '/fixture', body: { position: 'end' }, qs: { include: 'term' } };
			return await hook.call(context as never, request);
		}

		it('preserves single IDs, CSV, JSON lists, and resolved arrays without losing other fields', async () => {
			for (const [value, ids] of [
				[first, [first]],
				[` ${first}, ${second} `, [first, second]],
				[JSON.stringify([first, second]), [first, second]],
				[
					[first, second],
					[first, second],
				],
			]) {
				const result = await send(value);
				expect(result.body).toStrictEqual({ position: 'end', ...(query ? {} : { [key]: ids }) });
				expect(result.qs).toStrictEqual({ include: 'term', ...(query ? { [key]: ids } : {}) });
			}
		});

		it('rejects malformed or mixed lists as a whole', async () => {
			for (const bad of [
				',',
				'[]',
				'[bad',
				'["a",',
				'{}',
				'null',
				'undefined',
				'false',
				'*',
				'abc\u0000def',
				'["a","*"]',
				'["a",null]',
				'["a",1]',
				'["a",""]',
				'a,,b',
				'a,   ',
				[first, {}],
				[first, ' '],
				true,
			]) {
				await expect(send(bad)).rejects.toThrow(/valid.*ID/i);
			}
		});

		it('allows blank inputs only for optional filters', async () => {
			for (const empty of [null, undefined, '', '   ']) {
				if (query) expect((await send(empty)).qs).toStrictEqual({ include: 'term' });
				else await expect(send(empty)).rejects.toThrow(/valid.*ID/i);
			}
		});

		if (operation === 'deleteItems') {
			it('requires the target collection in both node versions', async () => {
				for (const missing of ['', { value: ' ' }, 'undefined', { value: '*' }, '..']) {
					await expect(send(first, missing)).rejects.toThrow(/collection/i);
				}
				expect((await send(first, 'legacy')).body).toMatchObject({ idsToDelete: [first] });
			});
		}
	});
}
