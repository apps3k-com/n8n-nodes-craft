/* eslint-disable @n8n/community-nodes/no-restricted-imports -- tests only */
import { describe, it, expect } from 'vitest';
import { NodeHelpers } from 'n8n-workflow';
import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INode,
	INodePropertyOptions,
} from 'n8n-workflow';
import { CraftDocuments } from '../CraftDocuments/CraftDocuments.node';
import { CraftDailyNotes } from '../CraftDailyNotes/CraftDailyNotes.node';

const schema = {
	name: 'Products',
	contentPropDetails: { key: 'label', name: 'Product' },
	properties: [
		{ name: 'External Key', type: 'text', key: 'code' },
		{ name: 'Stock', type: 'number', key: 'quantity' },
		{ name: 'Relation', type: 'relation', key: 'rel' },
	],
};
const row = {
	id: 'target',
	label: 'Lantern',
	properties: { code: 'AB', quantity: 1, untouched: true },
};
const data = { label: 'Lantern', code: 'AB', quantity: 2 };
function setup(
	node = new CraftDocuments(),
	params: IDataObject = {},
	batch = 1,
	itemSchema: unknown = schema,
	receipt?: unknown,
) {
	const input = {
		connectionScope: 'space',
		resource: 'collection',
		operation: 'upsertItem',
		...params,
	};
	const props = node.description.properties.filter((p) =>
		NodeHelpers.displayParameter(
			input,
			p,
			{ parameters: input, typeVersion: 2 } as INode,
			node.description,
		),
	);
	const action = (
		props.find((p) => p.name === 'operation')?.options as INodePropertyOptions[]
	)?.find((o) => o.value === 'upsertItem');
	const calls: { cred: string; opts: IHttpRequestOptions }[] = [];
	const values: IDataObject = {
		columns: { value: data },
		collectionId: { mode: 'list', value: 'c/1' },
		...input,
	};
	const ctx = {
		getNodeParameter: (name: string, def: unknown) => values[name] ?? def,
		getCredentials: async () => ({ apiUrl: 'https://example.invalid/base/' }),
		getNode: () => ({ typeVersion: 2 }),
		getExecuteData: () => ({
			data: { main: [Array.from({ length: batch }, () => ({ json: {} }))] },
		}),
		helpers: {
			httpRequestWithAuthentication: async (cred: string, opts: IHttpRequestOptions) => {
				calls.push({ cred, opts });
				if (opts.url.endsWith('/schema')) return itemSchema;
				return receipt ?? { items: [{ id: opts.method === 'POST' ? 'new' : 'target' }] };
			},
		},
	} as unknown as IExecuteSingleFunctions;
	return {
		action,
		props,
		calls,
		ctx,
		async run(rows: unknown, extra: IDataObject = {}) {
			const receive = action?.routing?.output?.postReceive?.[0];
			if (typeof receive !== 'function') throw new Error('Missing upsert action');
			return (
				await receive.call(
					ctx,
					[{ json: { items: rows, ...extra }, pairedItem: { item: 4 } }],
					{} as never,
				)
			)[0];
		},
	};
}
for (const [kind, node] of [
	['craftDocumentsApi', new CraftDocuments()],
	['craftDailyNotesApi', new CraftDailyNotes()],
] as const) {
	describe(kind + ' collection preview', () => {
		it('uses the existing collection picker and field mapper, starts as a preview and is absent on v1', () => {
			const { props, action } = setup(node);
			expect(action?.routing?.request?.method).toBe('GET');
			expect(action?.routing?.request?.qs).toEqual({ maxDepth: 0 });
			for (const name of ['columns', 'collectionId', 'matchColumn', 'writeChanges'])
				expect(props.filter((p) => p.name === name)).toHaveLength(1);
			expect(props.find((p) => p.name === 'writeChanges')?.default).toBe(false);
			expect(props.find((p) => p.name === 'columns')?.type).toBe('resourceMapper');
			const p = { resource: 'collection', operation: 'list' };
			const old = node.description.properties.find(
				(f) =>
					f.name === 'operation' &&
					NodeHelpers.displayParameter(
						p,
						f,
						{ parameters: p, typeVersion: 1 } as INode,
						node.description,
					),
			);
			expect(old?.options?.some((x) => 'value' in x && x.value === 'upsertItem')).toBe(false);
		});
		it('offers the actual title plus text and number columns by name', async () => {
			const { ctx } = setup(node);
			const get = node.methods.loadOptions.getMatchColumns;
			expect(typeof get).toBe('function');
			expect(await get.call(ctx as never)).toEqual([
				{ name: 'Product (Title)', value: 'title' },
				{ name: 'External Key', value: 'field:code' },
				{ name: 'Stock', value: 'field:quantity' },
			]);
		});
		it.each([
			[[], 'create'],
			[[row], 'update'],
		] as const)('previews without a write (%#)', async (rows, action) => {
			const { calls, run } = setup(node);
			expect(await run(rows)).toMatchObject({
				json: {
					preview: true,
					written: false,
					action,
					matchColumn: 'Product',
					matchValue: 'Lantern',
				},
				pairedItem: { item: 4 },
			});
			expect(calls.map((c) => [c.cred, c.opts.method])).toEqual([[kind, 'GET']]);
		});
		it('creates only for an exact, non-empty unmatched value', async () => {
			const { run, calls } = setup(node, { writeChanges: true, matchColumn: 'field:code' });
			expect(
				(await run([{ ...row, label: 'Different', properties: { code: 'ABC' } }])).json,
			).toMatchObject({ action: 'create', itemId: 'new', written: true });
			expect(calls[1]).toMatchObject({
				cred: kind,
				opts: {
					method: 'POST',
					url: 'https://example.invalid/base/collections/c%2F1/items',
					body: { items: [{ label: 'Lantern', properties: { code: 'AB', quantity: 2 } }] },
				},
			});
		});
		it('updates just the changed fields of the single matching row and never uses an input ID', async () => {
			const { calls, run } = setup(node, { writeChanges: true, matchColumn: 'field:code' });
			const output = await run([row]);
			expect(output.json).toMatchObject({
				action: 'update',
				itemId: 'target',
				written: true,
				preview: false,
			});
			expect(calls[1].opts.body).toEqual({
				itemsToUpdate: [{ id: 'target', properties: { quantity: 2 } }],
			});
			expect(calls[1].opts.method).toBe('PUT');
		});
		it('recognises a zero key, ignores empty fields and skips a write on repetition', async () => {
			const { calls, run } = setup(node, {
				writeChanges: true,
				matchColumn: 'field:quantity',
				columns: { value: { label: 'Lantern', quantity: 0, code: '' } },
			});
			expect(
				(await run([{ ...row, properties: { quantity: 0, code: 'keep' } }])).json,
			).toMatchObject({ action: 'unchanged', written: false, itemId: 'target' });
			expect(calls).toHaveLength(1);
		});
		it.each([
			[{}, [row, { ...row, id: 'other', label: ' Lantern ' }], /multiple|more than one/i],
			[{}, 'bad', /list/i],
			[{}, [{ label: 'Lantern' }], /invalid|id/i],
			[{}, [{ id: 'missing', properties: {} }], /title/i],
			[{ matchColumn: 'field:code' }, [{ ...row, properties: { code: ['AB'] } }], /value|text/i],
			[
				{ matchColumn: 'field:code', columns: { value: { label: 'Lantern', code: '  ' } } },
				[],
				/match/i,
			],
			[
				{ matchColumn: 'field:quantity', columns: { value: { label: 'Lantern', quantity: '0' } } },
				[row],
				/number/i,
			],
			[{ matchColumn: 'field:rel' }, [], /column/i],
			[{ matchColumn: 'field:old' }, [], /column/i],
			[{ columns: { value: { ...data, id: 'wrong' } } }, [], /field|column/i],
			[{ columns: { value: { ...data, missing: 'bad' } } }, [], /field|column/i],
			[{ columns: { value: { ...data, label: '  ' } } }, [], /title/i],
		] as const)('blocks ambiguous or invalid writes (%#)', async (params, rows, message) => {
			const { run, calls } = setup(node, { ...params, writeChanges: true } as IDataObject);
			await expect(run(rows)).rejects.toThrow(message);
			expect(calls.every((c) => c.opts.method === 'GET')).toBe(true);
		});
		it('returns only the change in the preview and preserves the exact matched key', async () => {
			const { run } = setup(node, {
				matchColumn: 'field:code',
				columns: { value: { ...data, code: ' AB ' } },
			});
			const output = (await run([row])).json;
			expect(output.changes).toEqual([{ column: 'Stock', previous: 1, value: 2 }]);
			expect(output).not.toHaveProperty('items');
			expect(output).not.toHaveProperty('body');
		});
		it('does not interpret text as numeric keys or change letter case', async () => {
			const { run } = setup(node, { matchColumn: 'field:code' });
			expect((await run([{ ...row, properties: { code: 'ab' } }])).json.action).toBe('create');
			const numeric = setup(node, {
				matchColumn: 'field:code',
				columns: { value: { label: 'Example', code: '007' } },
			});
			expect((await numeric.run([{ ...row, properties: { code: '7' } }])).json.action).toBe(
				'create',
			);
		});
		it('rejects duplicate or reserved keys and prevents malformed receipt retries', async () => {
			for (const key of ['id', 'label', '__proto__', 'code', 'constructor']) {
				const { run, calls } = setup(node, { writeChanges: true }, 1, {
					...schema,
					properties: [...schema.properties, { name: 'Duplicate', type: 'text', key }],
				});
				await expect(run([row])).rejects.toThrow(/duplicate|reserved/i);
				expect(calls.map((c) => c.opts.method)).toEqual(['GET']);
			}
			for (const receipt of [
				{},
				{ items: [{ id: ' ' }] },
				{ items: [{ id: 'wrong' }] },
				{ items: [{ id: 'target' }, { id: 'other' }] },
			]) {
				const { run, calls } = setup(node, { writeChanges: true }, 1, schema, receipt);
				await expect(run([row])).rejects.toThrow(/check the collection before retrying/i);
				expect(calls.map((c) => c.opts.method)).toEqual(['GET', 'PUT']);
			}
		});
		it('stops if Craft returns additional errors along with a list or write response', async () => {
			const { run, calls } = setup(node, { writeChanges: true });
			await expect(run([], { errors: [{ message: 'partial items' }] })).rejects.toThrow(
				/complete list/i,
			);
			expect(calls.every((c) => c.opts.method === 'GET')).toBe(true);
			const partial = setup(node, { writeChanges: true }, 1, schema, {
				items: [{ id: 'target' }],
				errors: [{ message: 'conflict' }],
			});
			await expect(partial.run([row])).rejects.toThrow(/check the collection before retrying/i);
			expect(partial.calls.map((c) => c.opts.method)).toEqual(['GET', 'PUT']);
		});
		it('stops on partial lists or multiple incoming items before writing', async () => {
			for (const args of [
				[1, { hasMore: true }],
				[1, { nextCursor: 'more' }],
				[2, {}],
			] as const) {
				const { run, calls } = setup(node, { writeChanges: true }, args[0]);
				await expect(run([], args[1])).rejects.toThrow(/list|Loop Over Items/i);
				expect(calls.every((c) => c.opts.method === 'GET')).toBe(true);
			}
		});
	});
}
