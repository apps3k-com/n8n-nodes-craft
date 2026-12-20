/* eslint-disable @n8n/community-nodes/no-restricted-imports -- tests only */
import { describe, it, expect } from 'vitest';
import { NodeHelpers } from 'n8n-workflow';
import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeParameters,
	INodePropertyOptions,
} from 'n8n-workflow';
import { CraftDocuments } from '../CraftDocuments/CraftDocuments.node';
import { CraftDailyNotes } from '../CraftDailyNotes/CraftDailyNotes.node';

const docs = new CraftDocuments();
const notes = new CraftDailyNotes();
const page = {
	id: 'd',
	type: 'page',
	markdown: 'Garden',
	content: [{ type: 'text', id: 'intro', markdown: 'Existing' }],
};
const table = { type: 'collection', id: 'new/table', markdown: 'Herbs' };
const saved = { ...page, content: [...page.content, table] };
const active = { items: [{ id: 'd', title: 'Garden' }] };
const empty = { items: [] };
const form = {
	column: [
		{ name: ' Pots ', type: 'number' },
		{ name: 'Season', type: 'singleSelect', choices: 'Spring\r\nSummer\n' },
	],
};
const schema = {
	name: 'Herbs',
	contentPropDetails: { name: 'Plant' },
	properties: [
		{ name: 'Pots', type: 'number' },
		{ name: 'Season', type: 'singleSelect', options: [{ name: 'Spring' }, { name: 'Summer' }] },
	],
};
const readback = {
	...schema,
	contentPropDetails: { key: 'title', name: 'Plant' },
	properties: [
		{ name: 'Pots', type: 'number', key: 'pots' },
		{
			name: 'Season',
			key: 'season',
			type: 'singleSelect',
			options: [
				{ name: 'Spring', color: 'pink' },
				{ name: 'Summer', color: 'yellow' },
			],
		},
	],
};
const receipt = { collectionBlockId: table.id, name: 'Herbs', schema: readback };
function setup(
	daily: boolean,
	overrides: INodeParameters = {},
	responses: unknown[] = [],
	batch = 1,
	version = 2,
) {
	const params: INodeParameters = {
		resource: 'collection',
		operation: 'createCollection',
		tableName: ' Herbs ',
		titleColumn: ' Plant ',
		newColumns: form,
		...(daily
			? { collectionDate: 'today' }
			: { connectionScope: 'space', collectionDocument: { mode: 'list', value: 'd' } }),
		...overrides,
	};
	const { description } = (daily ? notes : docs).getNodeType(version);
	const fields = description.properties.filter((p) =>
		NodeHelpers.displayParameter(params, p, { typeVersion: version }, description),
	);
	const op = (fields.find((p) => p.name === 'operation')?.options as INodePropertyOptions[])?.find(
		(o) => o.value === params.operation,
	);
	const calls: IHttpRequestOptions[] = [];
	const ctx = {
		getNode: () => ({ typeVersion: version }),
		getNodeParameter: (name: string, fallback: unknown) => params[name] ?? fallback,
		getExecuteData: () => ({ data: { main: [Array(batch).fill({ json: {} })] } }),
		getCredentials: async () => ({ apiUrl: 'https://test.invalid/api/' }),
		helpers: {
			httpRequestWithAuthentication: async (credential: string, req: IHttpRequestOptions) => {
				expect(credential).toBe(daily ? 'craftDailyNotesApi' : 'craftDocumentsApi');
				calls.push(req);
				const value = responses.shift();
				if (value instanceof Error) throw value;
				if (!value) throw new Error('Unexpected request');
				return value;
			},
		},
	} as unknown as IExecuteSingleFunctions;
	return {
		op,
		fields,
		calls,
		async run(data: IDataObject = page) {
			const pre = op?.routing?.send?.preSend?.[0];
			const post = op?.routing?.output?.postReceive?.[0];
			if (typeof pre !== 'function' || typeof post !== 'function')
				throw new Error('Missing action');
			const req = await pre.call(ctx, { method: 'GET', url: '/blocks' });
			const [result] = await post.call(ctx, [{ json: data, pairedItem: { item: 4 } }], {} as never);
			return { req, result };
		},
	};
}
describe('Create Collection', () => {
	it.each([true, false])(
		'has a v2-only preview with a document or date picker. Daily %s',
		(daily) => {
			expect(setup(daily, {}, [], 1, 1).op).toBeUndefined();
			const { op, fields } = setup(daily);
			expect(op?.routing?.request).toEqual({ method: 'GET', url: '/blocks' });
			expect(fields.some((f) => f.name === 'collectionId')).toBe(false);
			expect(fields.find((f) => f.name === 'writeCollection')).toMatchObject({
				default: false,
				noDataExpression: true,
			});
			expect(fields.find((f) => f.name === 'newColumns')).toMatchObject({
				type: 'fixedCollection',
				typeOptions: { multipleValues: true },
			});
			expect(fields.find((f) => f.name === 'collectionDate')?.default).toBe(
				daily ? 'today' : undefined,
			);
			expect(
				fields.find((f) => f.name === 'collectionDocument')?.modes?.[0].typeOptions
					?.searchListMethod,
			).toBe(daily ? undefined : 'searchDocuments');
		},
	);
	it.each(['text', 'number', 'boolean', 'singleSelect', 'multiSelect'])(
		'shows Choices only for the two choice types, including %s',
		(type) => {
			const columns = setup(false).fields.find((p) => p.name === 'newColumns')!;
			const group = columns.options!.find((p) => p.name === 'column')!;
			if (!('values' in group)) throw new Error('Missing column fields');
			const select = group.values.find((p) => p.name === 'choices')!;
			expect(
				NodeHelpers.displayParameter(
					{ type },
					select,
					{ typeVersion: 2 },
					docs.getNodeType(2).description,
				),
			).toBe(type === 'singleSelect' || type === 'multiSelect');
		},
	);
	it('previews the complete columns in a selected document, preserving item pairing', async () => {
		const p = setup(false, { connectionScope: 'selected', writeSync: true }, [active]);
		const { req, result } = await p.run();
		expect(req.qs).toEqual({ id: 'd', maxDepth: 1 });
		expect(result).toMatchObject({
			pairedItem: { item: 4 },
			json: {
				pageId: 'd',
				name: 'Herbs',
				position: 'end',
				titleColumn: 'Plant',
				columns: schema.properties,
				preview: true,
				written: false,
			},
		});
		expect(p.calls).toHaveLength(1);
		expect(p.calls[0]).toMatchObject({ method: 'GET', url: 'https://test.invalid/api/documents' });
	});
	it.each([true, false])(
		'posts once, binds to the checked page, then rereads the schema and location. Daily %s',
		async (daily) => {
			const p = setup(daily, { writeCollection: true }, [
				...(daily ? [] : [active, empty]),
				receipt,
				readback,
				saved,
			]);
			const { req, result } = await p.run();
			expect(req.qs).toEqual(daily ? { date: 'today', maxDepth: 1 } : { id: 'd', maxDepth: 1 });
			expect(result.json).toMatchObject({
				preview: false,
				written: true,
				collectionId: table.id,
				pageId: 'd',
				columns: schema.properties,
			});
			const issued = p.calls.slice(daily ? 0 : 2);
			expect(issued.map((x) => x.method)).toEqual(['POST', 'GET', 'GET']);
			expect(issued[0].url).toBe('https://test.invalid/api/collections');
			expect(issued[0].body).toEqual({ schema, position: { position: 'end', pageId: 'd' } });
			expect(issued[1]).toMatchObject({
				url: 'https://test.invalid/api/collections/new%2Ftable/schema',
				qs: { format: 'schema' },
			});
			expect(issued[2]).toMatchObject({
				url: 'https://test.invalid/api/blocks',
				qs: { id: 'd', maxDepth: 1 },
			});
		},
	);
	it('supports an explicit ISO date and first position', async () => {
		const p = setup(
			true,
			{ collectionDate: '2028-02-29', tablePosition: 'start', writeCollection: true },
			[receipt, readback, { ...page, content: [table, ...page.content] }],
		);
		expect((await p.run()).req.qs).toEqual({ date: '2028-02-29', maxDepth: 1 });
		expect(p.calls[0].body).toEqual({ schema, position: { position: 'start', pageId: 'd' } });
	});
	it('supports up to 20 extra columns and never carries inactive choices into text columns', async () => {
		const types = [
			'text',
			'boolean',
			'number',
			'date',
			'url',
			'email',
			'phone',
			'blockLink',
			'singleSelect',
			'multiSelect',
		];
		const column = Array.from({ length: 20 }, (_, i) => ({
			name: 'Column ' + i,
			type: types[i % types.length],
			choices: 'Yes\nNo',
		}));
		const { result } = await setup(true, { newColumns: { column } }).run();
		expect(result.json.columns).toEqual(
			column.map(({ name, type }) => ({
				name,
				type,
				...(type.endsWith('Select') ? { options: [{ name: 'Yes' }, { name: 'No' }] } : {}),
			})),
		);
		await expect(
			setup(true, { newColumns: { column: [...column, { name: 'Extra', type: 'text' }] } }).run(),
		).rejects.toThrow(/20/);
	});
	it('leaves the title column alone when there are no other columns', async () => {
		const { result } = await setup(true, { newColumns: {} }).run();
		expect(result.json.columns).toEqual([]);
	});
	it.each([
		{ tableName: '  ' },
		{ tableName: '\u200B\u200D' },
		{ tableName: 'A\nB' },
		{ titleColumn: ' ' },
		{ tablePosition: 'after' },
		{ collectionDate: '2026-02-29' },
		{ newColumns: { column: [{ name: 'PLANT', type: 'boolean' }] } },
		{
			newColumns: {
				column: [
					{ name: 'Price', type: 'text' },
					{ name: ' price ', type: 'number' },
				],
			},
		},
		{
			newColumns: {
				column: [
					{ name: 'Cafe\u0301', type: 'text' },
					{ name: 'Café', type: 'date' },
				],
			},
		},
		{ newColumns: { column: [{ name: ' ', type: 'text' }] } },
		{ newColumns: { column: [{ name: 'Row', type: 'relation' }] } },
		{ newColumns: { column: [{ name: 'Status', type: 'singleSelect', choices: '\r\n' }] } },
		{ newColumns: { column: [{ name: 'Status', type: 'multiSelect', choices: 'Yes\n yes' }] } },
		{ newColumns: { column: [{ name: 'Status', type: 'singleSelect', choices: 42 }] } },
		{ newColumns: { column: 'broken' } },
		{ newColumns: 'wrong' },
		{ newColumns: { unexpected: [] } },
	])('rejects invalid form %j without a write', async (bad) => {
		const p = setup(true, { ...bad, writeCollection: true });
		await expect(p.run()).rejects.toThrow(/name|column|position|date|choice|line/i);
		expect(p.calls).toEqual([]);
	});
	it('blocks multiple inputs before writing', async () => {
		const p = setup(false, { writeCollection: true }, [], 2);
		await expect(p.run()).rejects.toThrow(/one/i);
		expect(p.calls).toEqual([]);
	});
	it.each([{ items: [] }, { items: [{ id: 'd', isDeleted: true }] }, { ...active, hasMore: true }])(
		'requires an active accessible document',
		async (list) => {
			const p = setup(false, { writeCollection: true }, [list]);
			await expect(p.run()).rejects.toThrow(/document list|available document/i);
			expect(p.calls).toHaveLength(1);
		},
	);
	it('refuses direct IDs in Trash and mismatched returned IDs', async () => {
		await expect(
			setup(false, { collectionDocument: 'd', writeCollection: true }, [active, active]).run(),
		).rejects.toThrow(/Trash/i);
		await expect(
			setup(false, { writeCollection: true }, [active, empty]).run({ ...page, id: 'other' }),
		).rejects.toThrow(/page|document/i);
	});
	it.each([
		{ ...page, content: [{ ...table, markdown: ' herbs ' }] },
		{ ...page, hasMore: true },
		{ ...page, nextPageToken: 'next' },
		{ ...page, content: [{ id: 'without-type', markdown: 'Herbs' }] },
		{ ...page, content: [{ type: 'collection', id: 'x' }] },
		{ ...page, type: 'text' },
		{ ...page, content: [...page.content, ...page.content] },
		{ ...page, id: '' },
	])('stops at a duplicate name or malformed page %j', async (data) => {
		const p = setup(true, { writeCollection: true });
		await expect(p.run(data)).rejects.toThrow(/page|collection/i);
		expect(p.calls).toEqual([]);
	});
	it.each([
		[{ ...receipt, collectionBlockId: '' }, readback, saved],
		[{ ...receipt, name: 'Other' }, readback, saved],
		[receipt, { ...readback, properties: [] }, saved],
		[receipt, { ...readback, properties: readback.properties.slice().reverse() }, saved],
		[
			receipt,
			{
				...readback,
				properties: [readback.properties[0], { ...readback.properties[1], options: [] }],
			},
			saved,
		],
		[receipt, { ...readback, contentPropDetails: { name: 'Other' } }, saved],
		[receipt, { ...readback, contentPropDetails: { name: 'Plant' } }, saved],
		[receipt, { ...readback, contentPropDetails: { name: 'Plant', key: 'pots' } }, saved],
		[receipt, readback, page],
		[receipt, readback, { ...saved, id: 'other' }],
		[receipt, readback, { ...saved, content: [table, ...page.content] }],
	])(
		'treats a wrong receipt, column or position as an uncertain save',
		async (first, second, third) => {
			const p = setup(true, { writeCollection: true }, [first, second, third]);
			await expect(p.run()).rejects.toThrow(/check.*Craft/i);
			expect(p.calls.filter((c) => c.method === 'POST')).toHaveLength(1);
		},
	);
	it('does not expose remote details or retry after an interrupted save', async () => {
		const p = setup(true, { writeCollection: true }, [
			Object.assign(new Error('secret sent by API'), { httpCode: '403' }),
		]);
		await expect(p.run()).rejects.toThrow(/permission/i);
		expect(p.calls).toHaveLength(1);
	});
});
