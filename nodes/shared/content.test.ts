/* eslint-disable @n8n/community-nodes/no-restricted-imports -- vitest is a dev dependency */
import { describe, it, expect } from 'vitest';
import { NodeHelpers } from 'n8n-workflow';
import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	INodeParameters,
	INodePropertyOptions,
} from 'n8n-workflow';
import { CraftDocuments } from '../CraftDocuments/CraftDocuments.node';
import { CraftDailyNotes } from '../CraftDailyNotes/CraftDailyNotes.node';
import { connectionInfo } from './connectionInfo';
import { contentAction } from './contentActions';
import { nearbyPosition } from './textTarget';

const docs = new CraftDocuments(),
	daily = new CraftDailyNotes();
const time = '2026-03-01T10:12:34.500Z';
const old = '2026-03-01T10:00:00.000Z';
const meta = { lastModifiedAt: time, createdBy: 'secret owner' };
const root = { type: 'page', id: 'page', title: 'Trip' };
const plain = { id: 'a', type: 'text', markdown: 'Friday', metadata: meta };
const heading = { id: 'b', type: 'text', textStyle: 'h2', markdown: '## Lunch', metadata: meta };
const extra = { id: 'c', type: 'text', markdown: 'Drinks', metadata: meta };
const after = { id: 'added', type: 'text', markdown: '3. Mai', metadata: meta };
const note = { id: 'comment', author: 'private author', content: 'Meet at noon' };
const withComment = { ...heading, metadata: { ...meta, comments: [note] } };
const page = (...content: IDataObject[]) => ({ ...root, content });
const before = page(plain, heading, extra);
const active = { items: [{ id: 'page', title: 'Trip' }] },
	empty = { items: [] };
const locator = (value: string) => ({ __rl: true, mode: 'list', value });
const token = (id: string, parent = 'page', revision = time) =>
	locator(JSON.stringify([parent, id, revision]));
const receipt = (id: string) => ({ items: [{ id }] });
const tests = {
	addContent: { writeContent: true },
	addComment: { writeComment: true },
	moveParagraph: { writeMoveParagraph: true },
	deleteParagraph: { writeDeleteParagraph: true, confirmParagraph: 'Friday' },
};
type Action = keyof typeof tests;
const operations = Object.keys(tests) as Action[];
const connection = {
	space: {
		name: 'Example',
		timezone: 'Europe/Zurich',
		time: '2026-07-07T00:01:00.000+02:00',
		id: 'private',
	},
	utc: { time: '2026-07-06T22:01:00.000Z' },
	requester: { name: 'secret' },
	urlTemplates: { private: 'secret' },
};
function setup(
	node: CraftDocuments | CraftDailyNotes,
	operation: string,
	options: INodeParameters = {},
	responses: unknown[] = [],
	size = 1,
	version = 2,
) {
	const isDaily = node === daily;
	const values: INodeParameters = {
		resource: 'block',
		operation,
		connectionScope: 'space',
		...(isDaily
			? { paragraphDate: 'today', nearDate: 'today' }
			: { paragraphDocument: locator('page'), nearDocument: locator('page') }),
		paragraph: token('a'),
		anchorText: token('b'),
		nearText: token('b'),
		contentPosition: 'after',
		contentLines: { line: [{ kind: 'paragraph', text: '3. Mai' }] },
		commentText: 'Meet at noon',
		...options,
	};
	const calls: IHttpRequestOptions[] = [];
	const { description } = node.getNodeType(version);
	const fields = description.properties.filter((p) =>
		NodeHelpers.displayParameter(values, p, { typeVersion: version }, description),
	);
	const option = (
		fields.find((p) => p.name === 'operation')?.options as INodePropertyOptions[]
	)?.find((o) => o.value === operation);
	const ctx = {
		getNode: () => ({ typeVersion: version, name: 'Test' }),
		getNodeParameter: (name: string, def: unknown) => values[name] ?? def,
		getCredentials: async () => ({ apiUrl: 'https://test.invalid/api' }),
		getExecuteData: () => ({ data: { main: [Array(size).fill({ json: {} })] } }),
		helpers: {
			httpRequestWithAuthentication: async (name: string, req: IHttpRequestOptions) => {
				expect(name).toBe(isDaily ? 'craftDailyNotesApi' : 'craftDocumentsApi');
				calls.push(req);
				const out = responses.shift();
				if (out instanceof Error) throw out;
				if (out === undefined) throw Error('Missing fixture');
				return out;
			},
			assertBinaryData: () => ({ fileName: 'notes.txt', mimeType: 'text/plain' }),
			getBinaryDataBuffer: async () => Buffer.from('test'),
		},
	} as unknown as IExecuteSingleFunctions;
	const pre = option?.routing?.send?.preSend?.[0];
	const post = option?.routing?.output?.postReceive?.[0];
	const request = async () => {
		if (typeof pre !== 'function') throw Error('Missing preSend');
		return pre.call(ctx, { url: '/blocks', qs: { stale: true } });
	};
	const run = async (data: IDataObject = before) => {
		if (typeof post !== 'function') throw Error('Missing postReceive');
		if (pre) await request();
		const result = await post.call(ctx, [{ json: data, pairedItem: { item: 1 } }], {} as never);
		expect(result).toHaveLength(1);
		expect(result[0].pairedItem).toEqual({ item: 1 });
		return result[0].json;
	};
	const search = (filter = '', offset?: string, near = false) =>
		node.methods.listSearch[near ? 'searchPlacementText' : 'searchContentText'].call(
			ctx as unknown as ILoadOptionsFunctions,
			filter,
			offset,
		);
	return { option, fields, calls, run, request, search, ctx };
}

describe('Connection information', () => {
	for (const node of [docs, daily])
		it(
			node.description.name +
				' reports the Craft day without the requester, template URLs or internal identifiers',
			async () => {
				const flags = { resource: 'connection' };
				expect(setup(node, 'getInfo', flags, [], 1, 1).option).toBeUndefined();
				const { option, run, calls } = setup(node, 'getInfo', flags);
				expect(option?.routing?.request).toEqual({ method: 'GET', url: '/connection' });
				expect(await run(connection)).toEqual({
					spaceName: 'Example',
					timeZone: 'Europe/Zurich',
					today: '2026-07-07',
					localTime: connection.space.time,
					utcTime: connection.utc.time,
				});
				expect(calls).toHaveLength(0);
			},
		);
	it.each(
		[
			[],
			[connection, connection],
			[{}],
			[{ ...connection, hasMore: true }],
			[{ ...connection, space: { ...connection.space, name: '  ' } }],
			[{ ...connection, space: { ...connection.space, timezone: '' } }],
			[{ ...connection, utc: { time: 'yesterday' } }],
			[{ ...connection, space: { ...connection.space, time: '2026-02-31T12:00:00Z' } }],
		].map((rows) => ({ rows })),
	)('rejects invalid clocks or incomplete data %#', async ({ rows }) => {
		await expect(connectionInfo(rows.map((json) => ({ json })))).rejects.toThrow(/date|space/i);
	});
});
for (const node of [docs, daily])
	describe(node.description.name + ' guided actions', () => {
		const isDaily = node === daily;
		const reads = isDaily ? [] : [active, empty];
		const query = {
			maxDepth: 1,
			fetchMetadata: true,
			...(isDaily ? { date: 'today' } : { id: 'page' }),
		};
		const chosen = isDaily ? 'paragraphDate' : 'paragraphDocument';
		const current = isDaily ? 'nearDate' : 'nearDocument';
		const action = (
			operation: Action,
			options: INodeParameters = {},
			responses: unknown[] = [],
			size = 1,
		) => setup(node, operation, options, [...reads, ...responses], size);
		it.each(operations)(
			'shows %s only in v2 with a separate write switch and one page selector',
			async (op) => {
				expect(setup(node, op, {}, [], 1, 1).option).toBeUndefined();
				const { fields, option, request } = action(op);
				expect(option?.routing?.request).toEqual({ method: 'GET', url: '/blocks' });
				expect(fields.filter((f) => f.name === chosen)).toHaveLength(1);
				expect(fields.filter((f) => f.name.startsWith('write'))).toMatchObject([
					{ name: Object.keys(tests[op])[0], default: false, noDataExpression: true },
				]);
				expect(fields.filter((f) => f.name === 'anchorText')).toHaveLength(
					op === 'deleteParagraph' ? 0 : 1,
				);
				expect(fields.some((f) => f.name === 'confirmParagraph')).toBe(false);
				expect((await request()).qs).toEqual(query);
			},
		);
		it.each(operations)('never turns a hidden or non-boolean flag into a %s write', async (op) => {
			const flags = Object.assign({}, ...operations.map((k) => tests[k]), {
				[Object.keys(tests[op])[0]]: 'true',
			});
			const { run, calls } = action(op, flags);
			expect(await run()).toMatchObject({
				pageId: 'page',
				pageTitle: 'Trip',
				preview: true,
				written: false,
				changed: true,
			});
			expect(calls).toHaveLength(reads.length);
		});
		it.each(operations)('refuses batch writes for %s', async (op) => {
			const { run, calls } = action(op, tests[op], [], 2);
			await expect(run()).rejects.toThrow(/one input/i);
			expect(calls).toHaveLength(reads.length);
		});
		it.each(operations)('rejects missing, stale and cross-page selections for %s', async (op) => {
			const key = op === 'deleteParagraph' || op === 'moveParagraph' ? 'paragraph' : 'anchorText';
			const id = key === 'paragraph' ? 'a' : 'b';
			for (const value of [
				locator(''),
				locator('raw'),
				locator('["a", "b"]'),
				token('gone'),
				token(id, 'other'),
				token(id, 'page', old),
			]) {
				const { run, calls } = action(op, { ...tests[op], [key]: value });
				await expect(run()).rejects.toThrow(/choose|changed|page|select/i);
				expect(calls).toHaveLength(reads.length);
			}
		});
		it.each(operations)('refuses incomplete or duplicate page results before %s', async (op) => {
			for (const data of [
				{ ...before, hasMore: true },
				{ ...before, total: 7 },
				page(plain, heading, heading),
				page(plain, heading, { ...extra, error: true }),
			]) {
				const { run, calls } = action(op, tests[op]);
				await expect(run(data)).rejects.toThrow(/page|duplicate|incomplete/i);
				expect(calls).toHaveLength(reads.length);
			}
		});
		it('lists headings and plain paragraphs with stable positions and omits nested rows and private metadata', async () => {
			const selected = page(
				plain,
				{ ...extra, indentationLevel: 1 },
				heading,
				{ ...plain, id: 'nested', type: 'page' },
				{ ...plain, id: 'no-revision', metadata: {} },
			);
			for (const near of [true, false]) {
				const { search, calls } = action('addComment', {}, [selected]);
				const got = await search('lUNch', undefined, near);
				expect(got.results).toEqual([
					{ name: '3 · ## Lunch', value: token('b').value, description: 'Last changed ' + time },
				]);
				expect(calls.at(-1)?.qs).toEqual(query);
				expect(JSON.stringify(got)).not.toContain('secret');
			}
			const lines = Array.from({ length: 101 }, (_, index) => ({ ...heading, id: 'i' + index }));
			const listing = action('addComment', {}, [page(...lines), ...reads, page(...lines)]);
			const first = await listing.search();
			expect(first.paginationToken).toBe('100');
			expect((await listing.search('', String(first.paginationToken))).results).toHaveLength(1);
		});
		it('shows no stale selection when the page is empty', async () => {
			await expect(action('addComment', {}, [page()]).search()).rejects.toThrow(/heading|text/i);
		});

		it.each([
			['start', 0, { pageId: 'page', position: 'start' }],
			['before', 1, { siblingId: 'b', position: 'before' }],
			['after', 2, { siblingId: 'b', position: 'after' }],
			['end', 3, { pageId: 'page', position: 'end' }],
		] as const)(
			'inserts at %s and skips only a matching sequence in that slot',
			async (contentPosition, slot, position) => {
				const rows = [...before.content];
				rows.splice(slot, 0, after);
				const flags = {
					writeContent: true,
					contentPosition,
					...(position.position === 'start' || position.position === 'end'
						? { anchorText: token('stale') }
						: {}),
				};
				const save = action('addContent', flags, [receipt('added'), page(...rows)]);
				expect(await save.run()).toMatchObject({
					written: true,
					preview: false,
					firstPosition: slot + 1,
					blockIds: ['added'],
					lines: [{ kind: 'paragraph', text: '3. Mai' }],
				});
				expect(save.calls.slice(reads.length)).toMatchObject([
					{ method: 'POST', body: { blocks: [{ type: 'text', markdown: '3\\. Mai' }], position } },
					{ method: 'GET', qs: query },
				]);
				const repeat = action('addContent', flags);
				expect(await repeat.run(page(...rows))).toMatchObject({
					written: false,
					changed: false,
					firstPosition: slot + 1,
					blockIds: ['added'],
				});
				expect(repeat.calls).toHaveLength(reads.length);
				const wrong = [...before.content];
				wrong.splice(slot === 0 ? 3 : 0, 0, after);
				expect(await action('addContent', { contentPosition }).run(page(...wrong))).toMatchObject({
					changed: true,
					preview: true,
				});
			},
		);

		it('labels each proposed line and uses the single-line Craft page title without returning page metadata', async () => {
			const data = { ...before, markdown: 'Summer plans', title: undefined, metadata: meta };
			const output = await action('addContent').run(data);
			expect(output).toMatchObject({
				pageTitle: 'Summer plans',
				lines: [{ position: 3, style: 'Paragraph', text: '3. Mai' }],
			});
			expect(JSON.stringify(output)).not.toContain('secret owner');
			expect(
				await action('addContent').run({ ...data, markdown: 'Summer plans\nPrivate notes' }),
			).not.toHaveProperty('pageTitle');
		});
		it('stops text-relative writes on an incomplete page or unavailable connection', async () => {
			const options = { positionType: 'beforeText', markdownContent: 'Hello' };
			for (const response of [
				{ ...before, total: 8 },
				page({ ...heading, metadata: { ...meta, hasMore: true } }),
				Object.assign(new Error('private-error'), { statusCode: 429 }),
			]) {
				const { request, calls } = setup(node, 'insert', options, [...reads, response]);
				await expect(request()).rejects.toThrow(/^((?!private-error).)*(incomplete|rate limit)/i);
				expect(calls.every((call) => call.method === 'GET')).toBe(true);
			}
		});
		it('keeps multiline code and hides old fields when switching to a divider', async () => {
			const contentLines = {
				line: [
					{ kind: 'line', text: 'hidden' },
					{ kind: 'code', text: 'a\nb', language: 'javascript' },
				],
			};
			const { run } = action('addContent', { contentLines });
			expect((await run()).lines).toEqual([
				{ kind: 'line', style: 'Divider', text: '', position: 3 },
				{ kind: 'code', style: 'Code Block', position: 4, text: 'a\nb', language: 'javascript' },
			]);
		});
		it('rejects invalid positions and refuses to split an indented group', async () => {
			await expect(action('addContent', { contentPosition: 'sideways' }).run()).rejects.toThrow(
				/position/i,
			);
			await expect(
				action('addContent').run(page(plain, heading, { ...extra, indentationLevel: 1 })),
			).rejects.toThrow(/indent/i);
		});
		it('does not silently retry a partial or misordered insert', async () => {
			for (const replies of [
				[empty],
				[receipt('a')],
				[{ items: [{ id: 'one' }, { id: 'two' }] }],
				[receipt('added'), page(plain, after, heading, extra)],
				[receipt('added'), page(plain, heading, { ...after, markdown: 'Different' }, extra)],
				[receipt('added'), { ...page(plain, heading, after, extra), id: 'yesterday' }],
			]) {
				const { run, calls } = action('addContent', tests.addContent, replies);
				await expect(run()).rejects.toThrow(/could not confirm/i);
				expect(calls.filter((r) => r.method === 'POST')).toHaveLength(1);
			}
		});
		it('requires an exact standalone paragraph and a manual confirmation for deletion', async () => {
			const fields = action('deleteParagraph', tests.deleteParagraph).fields;
			expect(fields.find((f) => f.name === 'confirmParagraph')).toMatchObject({
				noDataExpression: true,
				required: true,
			});
			for (const confirmParagraph of ['', 'friday', ' Friday', 'Saturday']) {
				const { run, calls } = action('deleteParagraph', {
					writeDeleteParagraph: true,
					confirmParagraph,
				});
				await expect(run()).rejects.toThrow(/exact paragraph/i);
				expect(calls).toHaveLength(reads.length);
			}
		});
		it('verifies the deleted paragraph is absent and every neighbour remains', async () => {
			const { run, calls } = action('deleteParagraph', tests.deleteParagraph, [
				receipt('a'),
				page(heading, extra),
			]);
			expect(await run()).toMatchObject({ text: 'Friday', blockId: 'a', written: true });
			expect(calls[reads.length]).toMatchObject({ method: 'DELETE', body: { blockIds: ['a'] } });
			for (const replies of [[receipt('b')], [receipt('a'), page(heading)], [receipt('a'), before]])
				await expect(
					action('deleteParagraph', tests.deleteParagraph, replies).run(),
				).rejects.toThrow(/confirm/i);
		});
		it.each(['moveParagraph', 'deleteParagraph'] as const)(
			'refuses styled or nested text for %s',
			async (op) => {
				for (const data of [
					page({ ...plain, textStyle: 'h1' }, heading),
					page({ ...plain, indentationLevel: 1 }, heading),
					page(plain, { ...extra, indentationLevel: 1 }, heading),
					page({ ...plain, taskInfo: { state: 'todo' } }, heading),
					page({ ...plain, content: [extra] }, heading),
				]) {
					const { run, calls } = action(op, tests[op]);
					await expect(run(data)).rejects.toThrow(/indent|select|page/i);
					expect(calls).toHaveLength(reads.length);
				}
			},
		);
		it('refuses a paragraph with comments or unreadable comment metadata', async () => {
			for (const comments of [[note], null, [{}], [note, note], 'wrong']) {
				const { run, calls } = action('deleteParagraph', tests.deleteParagraph);
				await expect(run(page({ ...plain, metadata: { ...meta, comments } }))).rejects.toThrow(
					/comment/i,
				);
				expect(calls).toHaveLength(reads.length);
			}
		});
		it('moves relative to a different line and checks the new position', async () => {
			const saved = page(heading, { ...plain, metadata: { lastModifiedAt: old } }, extra);
			const { run, calls } = action('moveParagraph', tests.moveParagraph, [receipt('a'), saved]);
			expect(await run()).toMatchObject({
				originalPosition: 1,
				newPosition: 2,
				relativeTo: '## Lunch',
				written: true,
			});
			expect(calls[reads.length]).toMatchObject({
				method: 'PUT',
				body: { blockIds: ['a'], position: { position: 'after', siblingId: 'b' } },
			});
			await expect(
				action('moveParagraph', tests.moveParagraph, [receipt('a'), before]).run(),
			).rejects.toThrow(/confirm/i);
			await expect(action('moveParagraph', { anchorText: token('a') }).run()).rejects.toThrow(
				/different line/i,
			);
		});
		it.each(['before', 'start'])(
			'skips unchanged %s moves without saving',
			async (contentPosition) => {
				const { run, calls } = action('moveParagraph', { ...tests.moveParagraph, contentPosition });
				expect(await run()).toMatchObject({ changed: false, written: false, newPosition: 1 });
				expect(calls).toHaveLength(reads.length);
			},
		);
		it.each([{ commentId: 'comment' }, { items: [{ commentId: 'comment' }] }])(
			'accepts a single verified comment receipt %#',
			async (response) => {
				const { run, calls } = action('addComment', tests.addComment, [
					response,
					page(plain, withComment, extra),
				]);
				expect(await run()).toEqual({
					pageId: 'page',
					pageTitle: 'Trip',
					...(isDaily ? { date: 'today' } : {}),
					commentId: 'comment',
					comment: note.content,
					blockId: 'b',
					position: 2,
					text: '## Lunch',
					written: true,
					changed: true,
					preview: false,
				});
				expect(calls[reads.length]).toMatchObject({
					method: 'POST',
					body: { comments: [{ blockId: 'b', content: note.content }] },
				});
			},
		);
		it('never sends a second identical comment or returns its author', async () => {
			const { run, calls } = action('addComment', tests.addComment);
			const out = await run(page(withComment));
			expect(out).toMatchObject({ written: false, commentId: note.id, changed: false });
			expect(JSON.stringify(out)).not.toContain('private');
			expect(calls).toHaveLength(reads.length);
		});
		it('refuses ambiguous, missing or contradictory comment receipts and mismatched readback', async () => {
			for (const replies of [
				[empty],
				[{ items: [null] }],
				[{ items: [{ commentId: 'x' }, { commentId: 'y' }] }],
				[{ commentId: 'x', items: [{ commentId: 'x' }] }],
				[{ commentId: 'x' }, page(withComment)],
				[{ commentId: 'comment' }, before],
				[{ commentId: 'comment' }, page({ ...withComment, markdown: 'changed' })],
			]) {
				const { run, calls } = action('addComment', tests.addComment, replies);
				await expect(run()).rejects.toThrow(/confirm/i);
				expect(calls.filter((r) => r.method === 'POST')).toHaveLength(1);
			}
		});
		it.each(operations)('sanitizes uncertain %s writes and never retries them', async (op) => {
			const denied = Object.assign(new Error('private-error'), { statusCode: 403 });
			const { run, calls } = action(op, tests[op], [denied]);
			await expect(run()).rejects.toThrow(/^((?!private-error).)*write permission/);
			expect(calls).toHaveLength(reads.length + 1);
		});
		it.each(['insert', 'upload'])(
			'offers text placement only for v2 %s and verifies its parent and revision',
			async (operation) => {
				const options =
					operation === 'insert'
						? { positionType: 'beforeText', markdownContent: '**Hi**' }
						: { position: 'afterText' };
				const pick = {
					...options,
					referenceBlockId: 'hidden',
					siblingId: 'hidden',
					pageId: 'hidden',
				};
				const { fields, request, calls } = setup(node, operation, pick, [...reads, before]);
				expect(fields.map((p) => p.name)).toEqual(expect.arrayContaining([current, 'nearText']));
				expect(
					fields.some((f) =>
						[
							'pageId',
							'date',
							'targetPageId',
							'targetDate',
							'siblingId',
							'referenceBlockId',
						].includes(f.name),
					),
				).toBe(false);
				expect(
					setup(node, operation, pick, [], 1, 1).fields.some((p) => p.name === 'nearText'),
				).toBe(false);
				const req = await request();
				if (operation === 'upload') {
					expect(req.qs).toEqual({ position: 'after', siblingId: 'b', fileName: 'notes.txt' });
					expect(req.body).toEqual(Buffer.from('test'));
				} else
					expect(req.body).toEqual({
						blocks: [{ type: 'text', markdown: '**Hi**' }],
						position: { position: 'before', siblingId: 'b' },
					});
				expect(calls.at(-1)?.qs).toEqual(query);
				await expect(
					setup(node, operation, { ...pick, nearText: token('b', 'page', old) }, [
						...reads,
						before,
					]).request(),
				).rejects.toThrow(/changed/i);
			},
		);
		it('does not resolve an invalid position or ignore a hidden nested child', async () => {
			const { ctx } = action('addContent', {}, [page(heading, { ...extra, indentationLevel: 1 })]);
			const credential = isDaily ? 'craftDailyNotesApi' : 'craftDocumentsApi';
			await expect(nearbyPosition(ctx, credential, 'bad')).rejects.toThrow(/choose/i);
			await expect(nearbyPosition(ctx, credential, 'afterText')).rejects.toThrow(/indent/i);
			await expect(contentAction(credential, 'addContent').call(ctx, [])).rejects.toThrow(
				/single page/i,
			);
		});
	});
describe('Page safety', () => {
	it('excludes Trash before any document write', async () => {
		const { run, calls } = setup(docs, 'addContent', tests.addContent, [active, active]);
		await expect(run()).rejects.toThrow(/trash/i);
		expect(calls).toHaveLength(2);
	});
	it('checks a daily date before any write', async () => {
		const { run, calls } = setup(daily, 'addContent', {
			...tests.addContent,
			paragraphDate: '2026-02-31',
		});
		await expect(run()).rejects.toThrow(/date/i);
		expect(calls).toHaveLength(0);
	});
});
