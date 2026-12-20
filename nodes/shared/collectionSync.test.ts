/* eslint-disable @n8n/community-nodes/no-restricted-imports -- vitest is a dev dependency */
import { describe, expect, it } from 'vitest';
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

const schema = {
	name: 'Garden',
	contentPropDetails: { name: 'Plant', key: 'label' },
	properties: [
		{ name: 'Count', key: 'qty', type: 'number' },
		{ name: 'Code', key: 'ref', type: 'text' },
		{ name: 'State', key: 'stage', type: 'select', options: ['Ready', { name: 'Planned' }] },
		{ name: 'Link', key: 'link', type: 'relation' },
	],
};
const mint = { id: 'a', label: 'Mint', properties: { qty: 1, ref: '001', stage: 'Ready' } };
const rosemary = { id: 'b', label: 'Rosemary', properties: { qty: 0, ref: '002' } };
const newRow = { id: 'c', label: 'Sage', properties: { qty: 4, ref: '003', stage: 'Planned' } };
const updated = { ...mint, properties: { ...mint.properties, qty: 2 } };
const list = (...items: IDataObject[]) => ({ items });
const before = list(mint, rosemary),
	after = list(updated, rosemary, newRow);
const source =
	'Plant\tCount\tCode\tState\nMint\t2\t001\t\nRosemary\t0\t002\t\nSage\t4\t003\tPlanned';
function testSync(
	node = new CraftDocuments() as CraftDocuments | CraftDailyNotes,
	options: INodeParameters = {},
	responses: unknown[] = [before],
	input: IDataObject[] = [{}],
	version = 2,
) {
	const values: INodeParameters = {
		connectionScope: 'space',
		resource: 'collection',
		operation: 'syncItems',
		collectionId: { mode: 'list', value: 'c/1' },
		rowSource: 'paste',
		pastedRows: source,
		...options,
	};
	const { description } = node.getNodeType(version);
	const props = description.properties.filter((p) =>
		NodeHelpers.displayParameter(values, p, { typeVersion: version }, description),
	);
	const op = (props.find((p) => p.name === 'operation')?.options as INodePropertyOptions[])?.find(
		(o) => o.value === 'syncItems',
	);
	const calls: IHttpRequestOptions[] = [];
	const ctx = {
		getNodeParameter: (name: string, def: unknown) => values[name] ?? def,
		getNode: () => ({ typeVersion: version }),
		getExecuteData: () => ({ data: { main: [input.map((json) => ({ json }))] } }),
		getCredentials: async () => ({ apiUrl: 'https://test.invalid/api/' }),
		helpers: {
			httpRequestWithAuthentication: async (credential: string, req: IHttpRequestOptions) => {
				expect(credential).toBe(node.description.credentials?.[0].name);
				calls.push(req);
				const data = responses.shift();
				if (data instanceof Error) throw data;
				if (!data) throw Error('Missing fixture');
				return data;
			},
		},
	} as unknown as IExecuteSingleFunctions;
	return {
		props,
		op,
		calls,
		async run(data: IDataObject = schema) {
			const post = op?.routing?.output?.postReceive?.[0];
			if (typeof post !== 'function') throw new Error('Missing action');
			const result = await post.call(ctx, [{ json: data, pairedItem: { item: 0 } }], {} as never);
			expect(result).toHaveLength(1);
			expect(result[0].pairedItem).toEqual({ item: 0 });
			return result[0].json;
		},
	};
}

for (const node of [new CraftDocuments(), new CraftDailyNotes()]) {
	describe(node.description.name + ' collection sync', () => {
		it('starts in preview with one picker and separate spreadsheet and list inputs on v2', () => {
			const { props, op } = testSync(node);
			expect(op?.routing?.request).toMatchObject({ method: 'GET', qs: { format: 'schema' } });
			expect(op?.routing?.request?.url).toContain('encodeURIComponent');
			expect(testSync(node, {}, [], [{}], 1).op).toBeUndefined();
			for (const name of [
				'collectionId',
				'rowSource',
				'matchColumn',
				'writeLimit',
				'pastedRows',
				'writeSync',
			])
				expect(props.filter((p) => p.name === name)).toHaveLength(1);
			expect(props.find((p) => p.name === 'writeSync')).toMatchObject({
				default: false,
				noDataExpression: true,
			});
			expect(props.find((p) => p.name === 'writeLimit')).toMatchObject({
				default: 10,
				typeOptions: { minValue: 1, maxValue: 50 },
			});
			const listFields = testSync(node, { rowSource: 'input' }).props.map((p) => p.name);
			expect(listFields).toContain('listField');
			expect(listFields).not.toContain('pastedRows');
			const headers = testSync(node, { rowSource: 'columns' }).props.map((p) => p.name);
			for (const field of [
				'pastedRows',
				'listField',
				'matchColumn',
				'writeSync',
				'writeLimit',
				'columns',
			])
				expect(headers).not.toContain(field);
		});
		it('provides copyable headings and supported choices without loading rows', async () => {
			const { run, calls } = testSync(node, { rowSource: 'columns', writeSync: true });
			const result = await run();
			expect(result).toMatchObject({
				header: 'Plant\tCount\tCode\tState',
				preview: true,
				written: false,
			});
			expect(result.columns).toContainEqual(
				expect.objectContaining({ name: 'State', options: ['Ready', 'Planned'] }),
			);
			expect(result.excludedColumns).toEqual(['Link']);
			expect(calls).toHaveLength(0);
		});
		it('previews each change with real column names and never includes raw payloads', async () => {
			const { run, calls } = testSync(node);
			const result = await run();
			expect(result).toMatchObject({
				preview: true,
				written: false,
				withinLimit: true,
				summary: { create: 1, update: 1, unchanged: 1 },
				rows: [
					{
						row: 1,
						itemId: 'a',
						action: 'update',
						matchValue: 'Mint',
						changes: [{ column: 'Count', previous: 1, value: 2 }],
					},
					{ row: 2, itemId: 'b', action: 'unchanged', changes: [] },
					{ row: 3, action: 'create', matchValue: 'Sage' },
				],
			});
			expect(JSON.stringify(result)).not.toContain('"body"');
			expect(calls).toMatchObject([
				{
					method: 'GET',
					url: 'https://test.invalid/api/collections/c%2F1/items',
					qs: { maxDepth: 0 },
				},
			]);
		});
		it('writes one update and one create request then checks actual data and IDs', async () => {
			const { run, calls } = testSync(node, { writeSync: true, matchColumn: 'field:ref' }, [
				before,
				list(updated),
				list(newRow),
				after,
			]);
			expect(await run()).toMatchObject({
				preview: false,
				written: true,
				summary: { create: 1, update: 1, unchanged: 1 },
				rows: [{ itemId: 'a' }, { itemId: 'b' }, { itemId: 'c' }],
			});
			expect(calls.map((x) => x.method)).toEqual(['GET', 'PUT', 'POST', 'GET']);
			expect(calls[1].body).toEqual({ itemsToUpdate: [{ id: 'a', properties: { qty: 2 } }] });
			expect(calls[2].body).toEqual({
				items: [{ label: 'Sage', properties: { qty: 4, ref: '003', stage: 'Planned' } }],
			});
		});
		it('skips a fully repeated run', async () => {
			const { run, calls } = testSync(node, { writeSync: true }, [after]);
			expect(await run()).toMatchObject({
				written: false,
				summary: { create: 0, update: 0, unchanged: 3 },
			});
			expect(calls.map((x) => x.method)).toEqual(['GET']);
		});
		it('accepts a single list from Aggregate and preserves zero keys and leading zeros', async () => {
			const { run, calls } = testSync(
				node,
				{ rowSource: 'input', listField: 'Plants', matchColumn: 'field:qty', writeSync: true },
				[before, list({ id: 'b' }), list(mint, { ...rosemary, label: 'Thyme' })],
				[{ Plants: [{ plant: 'Thyme', Count: 0, Code: '002' }] }],
			);
			expect(await run()).toMatchObject({
				rows: [{ itemId: 'b', matchValue: 0, action: 'update' }],
			});
			expect(calls[1].body).toEqual({
				itemsToUpdate: [{ id: 'b', label: 'Thyme', properties: {} }],
			});
		});
	});
}

describe('Spreadsheet safety', () => {
	it.each([{ nextPage: 2 }, { nextPageToken: 'next' }, { hasMore: true }])(
		'refuses a partial schema or row list marked by %j before writing',
		async (partial) => {
			const columns = testSync(undefined, { writeSync: true }, []);
			await expect(columns.run({ ...schema, ...partial })).rejects.toThrow(/schema/i);
			expect(columns.calls).toEqual([]);
			const existing = testSync(undefined, { writeSync: true }, [{ ...before, ...partial }]);
			await expect(existing.run()).rejects.toThrow(/complete list/i);
			expect(existing.calls.map((c) => c.method)).toEqual(['GET']);
		},
	);
	it('handles Windows newlines, quoted tabs, quotes and accents without splitting the wrong rows', async () => {
		const { run } = testSync(undefined, {
			pastedRows: '\ufeff Plant \tCOUNT\tCode\r\n"Grüne ""Minze"""\t-2.5\t"one\ttwo"\r\n\r\n',
		});
		expect(await run()).toMatchObject({
			rows: [
				{
					row: 1,
					matchValue: 'Grüne "Minze"',
					changes: [{ column: 'Plant' }, { value: -2.5 }, { value: 'one\ttwo' }],
				},
			],
		});
	});
	it.each([
		['Plant\nMint\n Mint ', /duplicate|twice/i],
		['Plant\n  ', /row|title/i],
		['Plant\tCoUnt\tcount\nA\t2\t3', /duplicate|twice/i],
		['Plant\t\nA\t1', /heading|column/i],
		['Plant\tLink\nA\t1', /unsupported|support/i],
		['Plant\tWrong\nA\t1', /column|heading/i],
		['Plant\tCount\nA', /cell|column/i],
		['Plant\nA\tB', /cell|column/i],
		['Plant\tCount\nA\t1,23', /decimal|number/i],
		['Plant\tCount\nA\t1e300', /decimal|number/i],
		['Plant\tCount\nA\t9007199254740993', /decimal|number|precise/i],
		['Plant\tCount\nA\tNaN', /decimal|number/i],
		['Plant\tState\nMint\tDne', /option|choose/i],
		['Plant\n"Open', /quote/i],
		['Plant\n"Closed"outside', /quote/i],
		['Count\n2', /plant|title/i],
		['Plant\tCode\n\tX', /title|plant/i],
		['Plant\n' + Array.from({ length: 51 }, (_, i) => 'Row ' + i).join('\n'), /50/],
		['Plant\n' + 't'.repeat(100001), /large|size|characters/i],
	] as const)('rejects invalid pasted data before any write (%#)', async (pastedRows, error) => {
		const { run, calls } = testSync(undefined, { pastedRows, writeSync: true });
		await expect(run()).rejects.toThrow(error);
		expect(calls.some((r) => r.method !== 'GET')).toBe(false);
	});
	it('stops the whole batch when a late row matches twice', async () => {
		const { run, calls } = testSync(undefined, { writeSync: true }, [
			list(mint, newRow, { ...newRow, id: 'another' }),
		]);
		await expect(run()).rejects.toThrow(/more than one|duplicate/i);
		expect(calls.map((x) => x.method)).toEqual(['GET']);
	});
	it.each(
		[
			null,
			[],
			[1],
			['text'],
			[{ Plant: 'A', State: 1 }],
			[{ Plant: 'A', Count: true }],
			[{ Plant: 'A', Code: { text: 'bad' } }],
			[
				{ Plant: 'A', Count: 1 },
				{ Plant: 'B', Q: 1 },
			],
			[{ Plant: 'A', Code: 'a'.repeat(100001) }],
		].map((data) => ({ data })),
	)('stops on malformed aggregated data (%#)', async ({ data }) => {
		const { run, calls } = testSync(
			undefined,
			{ rowSource: 'input', writeSync: true },
			[before],
			[{ data }],
		);
		await expect(run()).rejects.toThrow(
			/row|field|column|list|number|select|text|characters|large/i,
		);
		expect(calls.some((r) => r.method !== 'GET')).toBe(false);
	});
	it('rejects several input items before writing', async () => {
		const { run, calls } = testSync(undefined, { writeSync: true }, [], [{}, {}]);
		await expect(run()).rejects.toThrow(/aggregate|one input/i);
		expect(calls).toHaveLength(0);
	});
	it('shows when the preview exceeds the allowed changes and stops a save', async () => {
		const { run } = testSync(undefined, { writeLimit: 1 });
		expect(await run()).toMatchObject({
			withinLimit: false,
			writeLimit: 1,
			summary: { create: 1, update: 1 },
		});
		const save = testSync(undefined, { writeLimit: 1, writeSync: true });
		await expect(save.run()).rejects.toThrow(/limit/i);
		expect(save.calls.map((r) => r.method)).toEqual(['GET']);
	});
	it.each([0, 51, 2.4, -1])('rejects invalid caps %d', async (writeLimit) => {
		await expect(testSync(undefined, { writeLimit }).run()).rejects.toThrow(/limit/i);
	});
	it.each([
		{ items: [], hasMore: true },
		{ items: [], nextCursor: 'abc' },
		{ items: [], errors: ['bad'] },
		{ items: [], total: 1 },
		{},
		list(mint, mint),
	])('blocks incomplete data (%#)', async (data) => {
		const { run, calls } = testSync(undefined, { writeSync: true }, [data]);
		await expect(run()).rejects.toThrow(/complete|duplicate/i);
		expect(calls.map((r) => r.method)).toEqual(['GET']);
	});
	it('checks both duplicate visible names and reserved schema keys', async () => {
		for (const item of [
			{ key: 'x', name: 'PLANT', type: 'text' },
			{ key: 'constructor', name: 'Fake', type: 'text' },
			{ key: 'qty', name: 'Double', type: 'number' },
		]) {
			const { run } = testSync(undefined, { writeSync: true });
			await expect(run({ ...schema, properties: [...schema.properties, item] })).rejects.toThrow(
				/duplicate|reserved|ambiguous/i,
			);
		}
	});
	it.each([
		[list({ id: 'b' })],
		[list()],
		[list(updated), list({ id: 'b' })],
		[list(updated), list(newRow), before],
		[list(updated), list(newRow), list(updated, rosemary, { ...newRow, id: 'other' })],
		[list(updated), list(newRow), list(mint, rosemary, newRow)],
		[list(updated), new Error('private data')],
	])(
		'reports uncertain or partial writes, never retries automatically (%#)',
		async (...responses) => {
			const { run, calls } = testSync(undefined, { writeSync: true }, [before, ...responses]);
			await expect(run()).rejects.toThrow(/check.+craft.+preview/i);
			expect(calls.filter((r) => r.method === 'PUT')).toHaveLength(1);
			expect(calls.filter((r) => r.method === 'POST').length).toBeLessThanOrEqual(1);
			expect(calls.some((r) => r.method === 'DELETE')).toBe(false);
		},
	);
});

it('keeps Sync Items in preview after switching from a saved single-row write', async () => {
	const { run, calls } = testSync(undefined, { writeChanges: true });
	expect(await run()).toMatchObject({ preview: true, written: false });
	expect(calls.map((c) => c.method)).toEqual(['GET']);
});
it('keeps both upsert controls visible after switching away from Show Column Names', () => {
	const fields = testSync(undefined, { operation: 'upsertItem', rowSource: 'columns' }).props.map(
		(p) => p.name,
	);
	expect(fields).toContain('matchColumn');
	expect(fields).toContain('writeChanges');
});

describe('spreadsheet numbers and actionable errors', () => {
	it('uses an explicit decimal separator for both sources and preserves native numbers', async () => {
		const { props, run } = testSync(undefined, {
			pastedRows: 'Plant\tCount\nMint\t-0,0000004',
			decimalSeparator: 'comma',
		});
		expect(props.find((p) => p.name === 'decimalSeparator')).toMatchObject({
			default: 'point',
			noDataExpression: true,
		});
		expect(testSync(undefined, { rowSource: 'columns' }).props.map((p) => p.name)).not.toContain(
			'decimalSeparator',
		);
		expect(await run()).toMatchObject({
			rows: [{ changes: [{ column: 'Count', value: -0.0000004 }] }],
		});
		const aggregate = testSync(
			undefined,
			{ rowSource: 'input', decimalSeparator: 'comma' },
			[before],
			[
				{
					data: [
						{ Plant: 'Mint', Count: 1.75 },
						{ Plant: 'Rosemary', Count: '0002,250' },
					],
				},
			],
		);
		expect(await aggregate.run()).toMatchObject({
			rows: [{ changes: [{ value: 1.75 }] }, { changes: [{ value: 2.25 }] }],
		});
	});
	it.each(['1.25', '1.000,25', '1,2,3', '3,141592653589793238', '0,' + '0'.repeat(24000) + '1'])(
		'rejects unclear number formats and precision loss in the right row (%#)',
		async (text) => {
			const { run, calls } = testSync(undefined, {
				pastedRows: 'Plant\tCount\nRosemary\t1\nMint\t' + text,
				writeSync: true,
				decimalSeparator: 'comma',
			});
			await expect(run()).rejects.toThrow(/row 2.+Count.+decimal/i);
			expect(calls).toHaveLength(0);
		},
	);
	it('identifies the bad choice by line and column without leaking the value', async () => {
		const { run } = testSync(undefined, { pastedRows: 'Plant\tState\nThyme\tReady\nSage\tSecret' });
		await expect(run()).rejects.toThrow(/^Row 2(?!.*Secret).*State/);
	});
	it('points to the first ambiguous row before either group is sent', async () => {
		const { run, calls } = testSync(undefined, { writeSync: true }, [
			list(mint, newRow, { ...newRow, id: 'another' }),
		]);
		await expect(run()).rejects.toThrow(/row 3.+more than one/i);
		expect(calls.map((c) => c.method)).toEqual(['GET']);
	});
	it('accepts empty error lists and reports malformed headings or options', async () => {
		const { run } = testSync(undefined, { rowSource: 'columns' });
		expect(await run({ ...schema, errors: [] })).toMatchObject({ preview: true });
		await expect(run({ ...schema, contentPropDetails: { key: 'label', name: 2 } })).rejects.toThrow(
			/column|malformed|heading/i,
		);
		await expect(
			run({ ...schema, properties: [{ ...schema.properties[2], options: {} }] }),
		).rejects.toThrow(/options|column|malformed/i);
	});
});

describe('Checkboxes and multiple choices in Sync Items', () => {
	const fields = {
		...schema,
		properties: [
			{ name: 'In stock', key: 'available', type: 'boolean' },
			{
				name: 'Season',
				key: 'season',
				type: 'multiSelect',
				options: ['Spring', { name: 'Summer' }, 'Red, green'],
			},
		],
	};
	const old = { ...mint, properties: { available: true, season: ['Spring', 'Summer'] } };
	const patched = { ...mint, properties: { available: false, season: ['Summer', 'Red, green'] } };
	const pasted = 'Plant\tIn stock\tSeason\r\nMint\tNein\t"Red, green\r\nSummer"';
	for (const node of [new CraftDocuments(), new CraftDailyNotes()]) {
		it(
			node.description.name + ' shows both headings and offers only existing options',
			async () => {
				const p = testSync(node, { rowSource: 'columns' });
				expect(await p.run(fields)).toMatchObject({
					header: 'Plant\tIn stock\tSeason',
					columns: [
						{ name: 'Plant' },
						{ type: 'boolean' },
						{ type: 'multiSelect', options: ['Spring', 'Summer', 'Red, green'] },
					],
					excludedColumns: [],
				});
				expect(p.calls).toEqual([]);
			},
		);
		it(
			node.description.name + ' saves false and multiple choices, verifying reordered options',
			async () => {
				const p = testSync(node, { writeSync: true, pastedRows: pasted }, [
					list(old),
					list({ id: 'a' }),
					list(patched),
				]);
				expect(await p.run(fields)).toMatchObject({
					written: true,
					rows: [
						{
							action: 'update',
							changes: [
								{ column: 'In stock', previous: true, value: false },
								{ column: 'Season', value: ['Red, green', 'Summer'] },
							],
						},
					],
				});
				expect(p.calls.map((c) => c.method)).toEqual(['GET', 'PUT', 'GET']);
				expect(p.calls[1].body).toEqual({
					itemsToUpdate: [
						{ id: 'a', properties: { available: false, season: ['Red, green', 'Summer'] } },
					],
				});
			},
		);
		it(node.description.name + ' does not write when only the order changed', async () => {
			const p = testSync(node, { writeSync: true, pastedRows: pasted }, [list(patched)]);
			expect(await p.run(fields)).toMatchObject({ written: false, summary: { unchanged: 1 } });
			expect(p.calls.map((c) => c.method)).toEqual(['GET']);
		});
		it(
			node.description.name + ' accepts native booleans and arrays from a previous step',
			async () => {
				const p = testSync(
					node,
					{ rowSource: 'input', writeSync: true },
					[list(), list({ id: 'a' }), list(patched)],
					[{ data: [{ Plant: 'Mint', 'In stock': false, Season: ['Red, green', 'Summer'] }] }],
				);
				expect(await p.run(fields)).toMatchObject({ written: true, summary: { create: 1 } });
				expect(p.calls[1].body).toEqual({
					items: [
						{ label: 'Mint', properties: { available: false, season: ['Red, green', 'Summer'] } },
					],
				});
			},
		);
	}
	it.each(['Yes', 'true', 'JA', 'wahr', '1', 1, true])(
		'accepts a checked value %j',
		async (value) => {
			const p = testSync(
				undefined,
				{ rowSource: 'input' },
				[list(old)],
				[{ data: [{ Plant: 'Mint', 'In stock': value }] }],
			);
			expect(await p.run(fields)).toMatchObject({ summary: { unchanged: 1 } });
		},
	);
	it.each(['No', 'FALSE', 'nein', 'Falsch', '0', 0, false])(
		'accepts an unchecked value %j',
		async (value) => {
			const p = testSync(
				undefined,
				{ rowSource: 'input' },
				[list(old)],
				[{ data: [{ Plant: 'Mint', 'In stock': value }] }],
			);
			expect(await p.run(fields)).toMatchObject({ rows: [{ changes: [{ value: false }] }] });
		},
	);
	it('preserves saved values for empty cells and an empty selection list', async () => {
		for (const v of ['', [], null]) {
			const p = testSync(
				undefined,
				{ rowSource: 'input', writeSync: true },
				[list(old)],
				[{ data: [{ Plant: 'Mint', 'In stock': ' ', Season: v }] }],
			);
			expect(await p.run(fields)).toMatchObject({ written: false, summary: { unchanged: 1 } });
			expect(p.calls).toHaveLength(1);
		}
	});
	it.each([
		{ 'In stock': 'occasionally' },
		{ 'In stock': 2 },
		{ 'In stock': ['Yes'] },
		{ Season: 42 },
		{ Season: ['Missing'] },
		{ Season: ['Summer', 'Summer'] },
		{ Season: ['Summer', false] },
		{ Season: ['Spring', ''] },
		{ Season: 'Spring, Summer' },
	])('rejects invalid checkbox or choice %j before any writes', async (extra) => {
		const p = testSync(
			undefined,
			{ rowSource: 'input', writeSync: true },
			[],
			[{ data: [{ Plant: 'A' }, { Plant: 'B', ...extra }] }],
		);
		await expect(p.run(fields)).rejects.toThrow(/Row 2.*(In stock|Season)/i);
		expect(p.calls).toEqual([]);
	});
	it('counts nested list content towards the input limit', async () => {
		const p = testSync(
			undefined,
			{ rowSource: 'input' },
			[],
			[{ data: [{ Plant: 'A', Season: ['s'.repeat(100001)] }] }],
		);
		await expect(p.run(fields)).rejects.toThrow(/100,000/);
		expect(p.calls).toEqual([]);
	});
	it('flags incomplete readback rather than ignoring mismatched selections', async () => {
		const p = testSync(undefined, { writeSync: true, pastedRows: pasted }, [
			list(old),
			list({ id: 'a' }),
			list({ ...patched, properties: { available: false, season: ['Summer'] } }),
		]);
		await expect(p.run(fields)).rejects.toThrow(/confirm saved values/i);
		expect(p.calls.map((c) => c.method)).toEqual(['GET', 'PUT', 'GET']);
	});
});
