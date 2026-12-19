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

const docs = new CraftDocuments(),
	daily = new CraftDailyNotes();
const time = '2026-03-01T10:12:34.500Z';
const more = '2026-03-01T10:12:58.000Z';
const text = {
	id: 'p',
	type: 'text',
	markdown: 'Meet on Friday.',
	metadata: { lastModifiedAt: time, createdBy: 'Private' },
};
const other = { ...text, id: 'other' };
const changed = { ...text, markdown: 'Meet on Saturday.', metadata: { lastModifiedAt: more } };
const page = (...content: IDataObject[]) => ({
	type: 'page',
	id: 'doc',
	markdown: 'Root',
	content,
});
const before = page(text, other),
	after = page(changed, other);
const documents = { items: [{ id: 'doc', title: 'Schedule' }] };
const bin = { items: [] };
const received = { items: [{ id: 'p', type: 'text', markdown: changed.markdown }] };
const locator = (value: string) => ({ mode: 'list', value, __rl: true });
const token = JSON.stringify(['doc', 'p', time]);
const scopeParams = { paragraphDocument: locator('doc'), connectionScope: 'space' };
function editor(
	node: CraftDocuments | CraftDailyNotes = docs,
	overrides: INodeParameters = {},
	responses: unknown[] = [],
	version = 2,
	size = 1,
) {
	const isDaily = node === daily;
	const values: INodeParameters = {
		resource: 'block',
		operation: 'editParagraph',
		...(isDaily ? { paragraphDate: 'today' } : scopeParams),
		paragraph: locator(token),
		newText: changed.markdown,
		...overrides,
	};
	const { description } = node.getNodeType(version);
	const fields = description.properties.filter((p) =>
		NodeHelpers.displayParameter(values, p, { typeVersion: version }, description),
	);
	const ops = fields.filter((p) => p.name === 'operation');
	const op = (ops[0].options as INodePropertyOptions[]).find((p) => p.value === 'editParagraph');
	const calls: IHttpRequestOptions[] = [];
	const ctx = {
		getNode: () => ({ typeVersion: version }),
		getNodeParameter: (name: string, def: unknown) => values[name] ?? def,
		getExecuteData: () => ({
			data: { main: [Array.from({ length: size }, () => ({ json: {} }))] },
		}),
		getCredentials: async () => ({ apiUrl: 'https://test.invalid/api' }),
		helpers: {
			httpRequestWithAuthentication: async (name: string, req: IHttpRequestOptions) => {
				expect(name).toBe(isDaily ? 'craftDailyNotesApi' : 'craftDocumentsApi');
				calls.push(req);
				const out = responses.shift();
				if (out instanceof Error) throw out;
				if (out === undefined) throw Error('Missing fixture');
				return out;
			},
		},
	};
	return {
		fields,
		op,
		ops,
		calls,
		async search(filter = '', offset?: string) {
			return node.methods.listSearch.searchParagraphs.call(
				ctx as unknown as ILoadOptionsFunctions,
				filter,
				offset,
			);
		},
		async run(data: IDataObject = before, expressionsAfterRead: INodeParameters = {}) {
			const pre = op?.routing?.send?.preSend?.[0],
				post = op?.routing?.output?.postReceive?.[0];
			if (typeof pre !== 'function' || typeof post !== 'function') throw Error('Missing action');
			const context = ctx as unknown as IExecuteSingleFunctions;
			const req = await pre.call(context, { method: 'GET', url: '/blocks' });
			Object.assign(values, expressionsAfterRead);
			const result = await post.call(
				context,
				[{ json: data, pairedItem: { item: 1 } }],
				{} as never,
			);
			expect(result).toHaveLength(1);
			expect(result[0].pairedItem).toEqual({ item: 1 });
			return { req, out: result[0].json };
		},
	};
}
for (const node of [docs, daily]) {
	const isDaily = node === daily;
	const pre = () => (isDaily ? [] : [documents, bin]);
	const query = {
		maxDepth: 1,
		fetchMetadata: true,
		...(isDaily ? { date: 'today' } : { id: 'doc' }),
	};
	describe(node.description.name + ' paragraph editor', () => {
		it('only adds the action in v2 with a separate confirmation and dependent picker', () => {
			const old = editor(node, {}, [], 1);
			expect(old.ops).toHaveLength(1);
			expect(old.op).toBeUndefined();
			expect(old.fields.some((p) => p.name === 'paragraph')).toBe(false);
			const { fields, op, ops } = editor(node);
			expect(ops).toHaveLength(1);
			expect(ops[0].default).toBe('get');
			expect(op?.routing?.request).toMatchObject({ method: 'GET', url: '/blocks' });
			expect(fields.filter((p) => p.name === 'paragraph')).toHaveLength(1);
			expect(fields.find((p) => p.name === 'paragraph')).toMatchObject({
				type: 'resourceLocator',
				required: true,
				typeOptions: {
					loadOptionsDependsOn: expect.arrayContaining([
						isDaily ? 'paragraphDate' : 'paragraphDocument.value',
					]),
				},
				modes: [
					{ type: 'list', typeOptions: { searchable: true, searchListMethod: 'searchParagraphs' } },
				],
			});
			expect(fields.find((p) => p.name === 'writeParagraph')).toMatchObject({
				default: false,
				noDataExpression: true,
			});
			expect(fields.find((p) => p.name === 'newText')).toMatchObject({ required: true });
			expect(fields.map((p) => p.name)).toContain(isDaily ? 'paragraphDate' : 'paragraphDocument');
			expect(fields.map((p) => p.name)).not.toContain(
				isDaily ? 'paragraphDocument' : 'paragraphDate',
			);
			expect(editor(node, { operation: 'update' }).fields.map((p) => p.name)).not.toContain(
				'writeParagraph',
			);
		});
		it('picks by text, disambiguates by position and omits the body and author from stored values', async () => {
			const { search, calls } = editor(node, {}, [
				...pre(),
				page({ id: 'i', type: 'image' }, text, other),
			]);
			const found = await search('FRIDAY');
			expect(found.results).toHaveLength(2);
			expect(found.results[0].name).toContain(text.markdown);
			expect(found.results[0].name).toContain('2');
			expect(found.results[1].name).toContain('3');
			expect(found.results[0].value).toBe(token);
			expect(JSON.stringify(found)).not.toContain('Private');
			expect(calls.at(-1)).toMatchObject({
				url: 'https://test.invalid/api/blocks',
				method: 'GET',
				qs: query,
			});
		});
		it('previews the complete before and after text without carrying over any write switch', async () => {
			const { run, calls } = editor(
				node,
				{ writeProject: true, writeChanges: true, writeSync: true },
				pre(),
			);
			const { req, out } = await run();
			expect(req.qs).toEqual(query);
			expect(out).toMatchObject({
				id: 'p',
				position: 1,
				original: text.markdown,
				replacement: changed.markdown,
				preview: true,
				written: false,
			});
			expect(JSON.stringify(out)).not.toContain('Private');
			expect(calls.every((r) => r.method === 'GET')).toBe(true);
		});
		it('writes one chosen paragraph and verifies it on a fresh page read', async () => {
			const { run, calls } = editor(node, { writeParagraph: true }, [...pre(), received, after]);
			const { out } = await run();
			expect(out).toMatchObject({ written: true, preview: false, id: 'p' });
			expect(calls.slice(-2)).toMatchObject([
				{
					url: 'https://test.invalid/api/blocks',
					method: 'PUT',
					body: { blocks: [{ id: 'p', markdown: changed.markdown }] },
				},
				{ method: 'GET', qs: query },
			]);
			expect(calls.filter((r) => r.method !== 'GET')).toHaveLength(1);
		});
		it('does not rewrite an identical paragraph on a repeat run', async () => {
			const { run, calls } = editor(node, { writeParagraph: true }, pre());
			expect((await run(after)).out).toMatchObject({ written: false, changed: false });
			expect(calls.every((r) => r.method === 'GET')).toBe(true);
		});
		it.each([
			page(other),
			{ ...before, id: 'different' },
			page({ ...text, metadata: { lastModifiedAt: more } }),
			page({ ...text, type: 'page' }),
			page({ ...text, taskInfo: {} }),
			page({ ...text, markdown: '**Bold**' }),
			page({ ...text, textStyle: 'h2' }),
			page({ ...text, listStyle: 'bullet' }),
			page({ ...text, decorations: ['box'] }),
			page({ ...text, metadata: {} }),
			page(text, text),
			{ error: 'failed', ...before },
			{ ...before, hasMore: true },
			{ ...before, content: 'bad' },
		])(
			'stops before writing to a missing, changed, unsafe or ambiguous target (%#)',
			async (data) => {
				const { run, calls } = editor(node, { writeParagraph: true }, pre());
				await expect(run(data)).rejects.toThrow(
					/paragraph|document|page|note|refresh|choose|available/i,
				);
				expect(calls.some((r) => r.method !== 'GET')).toBe(false);
			},
		);
		it.each([
			'',
			'  ',
			'a\nb',
			'1. Item',
			'# Title',
			'- [ ] Task',
			'**Emphasis**',
			'[link](page)',
			'--\nabc',
		])('rejects empty or marked up replacement text (%#)', async (newText) => {
			const { run, calls } = editor(node, { writeParagraph: true, newText }, pre());
			await expect(run()).rejects.toThrow(/line|plain|text/i);
			expect(calls.some((r) => r.method !== 'GET')).toBe(false);
		});
		it.each([
			[{ items: [] }],
			[{ items: [{ ...changed, id: 'wrong' }] }],
			[received, before],
			[received, { ...after, id: 'switched' }],
			[new Error('private')],
		])(
			'gives a recovery step for unexpected writes without issuing a retry (%#)',
			async (...responses) => {
				const { run, calls } = editor(node, { writeParagraph: true }, [...pre(), ...responses]);
				await expect(run()).rejects.toThrow(/check.+craft/i);
				expect(calls.filter((r) => r.method !== 'GET')).toHaveLength(1);
			},
		);
		it('blocks multiple inputs', async () => {
			const { run, calls } = editor(node, { writeParagraph: true }, pre(), 2, 2);
			await expect(run()).rejects.toThrow(/one input/i);
			expect(calls.some((r) => r.method !== 'GET')).toBe(false);
		});
	});
}

describe('target restrictions and pagination', () => {
	it('checks the actual replacement value used for the write', async () => {
		const { run, calls } = editor(daily, { writeParagraph: true });
		await expect(run(before, { newText: '# Heading' })).rejects.toThrow(/plain|new text/i);
		expect(calls).toHaveLength(0);
	});
	it('keeps transport details out of errors from the document check', async () => {
		const { search } = editor(docs, {}, [
			Object.assign(new Error('private data'), { statusCode: 401 }),
		]);
		await expect(search()).rejects.toThrow(/^(?!.*private).*credential/i);
	});
	it('keeps transport details out of errors from the Trash check', async () => {
		const { run } = editor(docs, {}, [
			documents,
			Object.assign(new Error('private data'), { statusCode: 429 }),
		]);
		await expect(run()).rejects.toThrow(/^(?!.*private).*wait/i);
	});
	it('uses the selected connection without a Space-only Trash query', async () => {
		const { run, calls } = editor(docs, { connectionScope: 'selected' }, [documents]);
		expect((await run()).out.preview).toBe(true);
		expect(calls).toHaveLength(1);
		expect(calls[0].url).toBe('https://test.invalid/api/documents');
	});
	it.each([
		[{ items: [] }],
		[{ items: [{ id: 'doc', isDeleted: true }] }],
		[documents, documents],
		[documents, { items: [], hasMore: true }],
	])('rejects inaccessible and trashed documents (%#)', async (...responses) => {
		const { run, calls } = editor(docs, { writeParagraph: true }, responses);
		await expect(run()).rejects.toThrow(/document|trash/i);
		expect(calls.every((r) => r.method === 'GET')).toBe(true);
	});
	it('supports search pagination and limits results to plain paragraphs in the first level', async () => {
		const data = page(
			...Array.from({ length: 101 }, (_, index) => ({ ...text, id: 'p' + index })),
			{ ...text, id: 'task', taskInfo: {} },
			{ ...text, id: 'list', listStyle: 'bullet' },
			{ ...text, id: 'sub', type: 'page', content: [text] },
			{ ...text, id: 'bad', markdown: '*text*' },
		);
		const { search } = editor(daily, {}, [data, data]);
		const first = await search('meet');
		expect(first.results).toHaveLength(100);
		expect(first.paginationToken).toBe('100');
		const last = await search('meet', String(first.paginationToken));
		expect(last.results).toHaveLength(1);
		expect(last.paginationToken).toBeUndefined();
	});
	it.each([null, 'id', '[1,2,3]', 'not a selection', '[]', '{"id":"p"}'])(
		'rejects an incorrect selection (%#)',
		async (value) => {
			const { run, calls } = editor(daily, { writeParagraph: true, paragraph: value });
			await expect(run()).rejects.toThrow(/choose|select|paragraph/i);
			expect(calls).toHaveLength(0);
		},
	);
	it('validates day or document before a picker request', async () => {
		await expect(editor(daily, { paragraphDate: '2027-02-29' }).search()).rejects.toThrow(/date/i);
		await expect(editor(docs, { paragraphDocument: '' }).search()).rejects.toThrow(/document/i);
	});
});
