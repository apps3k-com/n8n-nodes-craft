/* eslint-disable @n8n/community-nodes/no-restricted-imports -- tests only */
import { describe, it, expect } from 'vitest';
import { NodeHelpers } from 'n8n-workflow';
import type {
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeParameters,
	INodePropertyOptions,
} from 'n8n-workflow';
import { CraftDocuments } from '../CraftDocuments/CraftDocuments.node';
import { CraftDailyNotes } from '../CraftDailyNotes/CraftDailyNotes.node';

const schema = {
	contentPropDetails: { name: 'Product', key: 'label' },
	properties: [
		{ name: 'Price', type: 'number', key: 'price' },
		{ name: 'Stage', type: 'singleSelect', key: 'stage' },
		{ name: 'Details', type: 'text', key: 'details' },
		{ name: 'Created', type: 'date', key: 'created' },
	],
};
const active = { id: 'a', name: 'Overview', type: 'table', isActive: true };
const other = { id: 'b/2', name: 'Catalog', type: 'gallery', isActive: false };
const listing = { collectionBlockId: 'c/1', activeViewId: 'a', views: [active, other] };
const methods = {
	listViews: 'GET',
	createView: 'POST',
	renameView: 'PUT',
	setActiveView: 'PUT',
	deleteView: 'DELETE',
};
const locator = (value: string) => ({ mode: 'list', value });
for (const [kind, node] of [
	['craftDocumentsApi', new CraftDocuments()],
	['craftDailyNotesApi', new CraftDailyNotes()],
] as const) {
	function setup(
		operation: string,
		values: INodeParameters = {},
		data: unknown = listing,
		version = 2,
	) {
		const parameters: INodeParameters = {
			connectionScope: 'space',
			resource: 'collection',
			operation,
			collectionId: locator('c/1'),
			viewId: locator('b/2'),
			viewType: 'table',
			...values,
		};
		const { description } = node.getNodeType(version);
		const props = description.properties.filter((p) =>
			NodeHelpers.displayParameter(parameters, p, { typeVersion: version }, description),
		);
		const options = props.find((p) => p.name === 'operation')?.options as INodePropertyOptions[];
		const action = options?.find((o) => o.value === operation);
		const calls: { credential: string; options: IHttpRequestOptions }[] = [];
		const ctx = {
			getNodeParameter: (name: string, def: unknown) => parameters[name] ?? def,
			getCredentials: async () => ({ apiUrl: 'https://example.invalid/base/' }),
			getNode: () => ({ typeVersion: version }),
			getExecuteData: () => ({ data: { main: [[{ json: {} }]] } }),
			helpers: {
				httpRequestWithAuthentication: async (credential: string, options: IHttpRequestOptions) => {
					calls.push({ credential, options });
					return options.url.endsWith('/schema') ? schema : data;
				},
			},
		} as unknown as IExecuteSingleFunctions;
		return {
			action,
			props,
			ctx,
			calls,
			async prepare() {
				const prepare = action?.routing?.send?.preSend?.[0];
				if (typeof prepare !== 'function') throw new Error('Missing action');
				return prepare.call(ctx, { ...action?.routing?.request } as IHttpRequestOptions);
			},
		};
	}
	describe(kind + ' collection views', () => {
		it('exposes five view actions only in version 2 and keeps the selector unique', () => {
			for (const [operation, method] of Object.entries(methods)) {
				const { props, action } = setup(operation);
				expect(action?.routing?.request?.method).toBe(method);
				expect(props.filter((p) => p.name === 'collectionId')).toHaveLength(1);
				expect(props.filter((p) => p.name === 'viewId')).toHaveLength(
					['renameView', 'setActiveView', 'deleteView'].includes(operation) ? 1 : 0,
				);
				expect(props.some((p) => p.name === 'viewName')).toBe(
					['createView', 'renameView'].includes(operation),
				);
				expect(props.some((p) => p.name === 'confirmDeleteView')).toBe(operation === 'deleteView');
				expect(props.some((p) => p.name === 'viewGroupColumn')).toBe(false);
				expect(setup(operation, {}, listing, 1).action).toBeUndefined();
			}
			expect(
				setup('createView', { viewType: 'kanban' }).props.find((p) => p.name === 'viewGroupColumn')
					?.required,
			).toBe(true);
			expect(setup('deleteView').props.find((p) => p.name === 'confirmDeleteView')?.default).toBe(
				false,
			);
		});
		it('lists stored views, searches by name and shows which view is active', async () => {
			const { ctx, calls, action } = setup('listViews');
			expect(action?.routing?.request?.url).toContain('encodeURIComponent');
			const search = node.methods.listSearch.searchCollectionViews;
			const all = await search.call(ctx as never);
			expect(all.results.map((r) => r.value)).toEqual(['a', 'b/2']);
			expect(all.results[0].name).toContain('Overview');
			expect(all.results[0].name).toMatch(/active/i);
			expect((await search.call(ctx as never, 'TAL')).results.map((r) => r.value)).toEqual(['b/2']);
			expect(calls[0]).toMatchObject({
				credential: kind,
				options: { method: 'GET', url: 'https://example.invalid/base/collections/c%2F1/views' },
			});
		});
		it('limits grouping to compatible fields while supporting number sorting', async () => {
			const { ctx } = setup('createView', { viewType: 'kanban' });
			const group = await node.methods.loadOptions.getViewGroupColumns.call(ctx as never);
			expect(group.map((r) => r.value)).toEqual(['label', 'stage', 'details', 'created']);
			const sort = await node.methods.loadOptions.getViewSortColumns.call(ctx as never);
			expect(sort.map((r) => r.value)).toContain('price');
		});
		it('creates a basic table without stale settings, a sorted gallery and a grouped board', async () => {
			expect(
				(await setup('createView', { viewName: ' New ', viewGroupColumn: 'price' }).prepare()).body,
			).toEqual({ view: { name: 'New', type: 'table' } });
			expect(
				(
					await setup('createView', {
						viewName: 'Showcase',
						viewType: 'gallery',
						viewSortColumn: 'price',
						viewDescending: true,
					}).prepare()
				).body,
			).toEqual({
				view: {
					name: 'Showcase',
					type: 'gallery',
					sortBy: [{ property: 'price', ascending: false }],
				},
			});
			expect(
				(
					await setup('createView', {
						viewName: 'Workflow',
						viewType: 'kanban',
						viewGroupColumn: 'stage',
					}).prepare()
				).body,
			).toEqual({
				view: {
					name: 'Workflow',
					type: 'kanban',
					groupBy: [{ property: 'stage', ascending: true }],
				},
			});
		});
		it('renames without changing layout and sends only the selected ID to set active', async () => {
			const rename = await setup('renameView', {
				viewName: 'New Title',
				viewType: 'kanban',
			}).prepare();
			expect(rename.body).toEqual({ view: { name: 'New Title' } });
			expect(rename.url).toBe('/collections/c%2F1/views/b%2F2');
			const select = await setup('setActiveView').prepare();
			expect(select.url).toBe('/collections/c%2F1/active-view');
			expect(select.body).toEqual({ viewId: 'b/2' });
		});
		it('deletes only an explicitly confirmed inactive view', async () => {
			const remove = await setup('deleteView', { confirmDeleteView: true }).prepare();
			expect(remove.url).toBe('/collections/c%2F1/views/b%2F2');
			expect(remove.body).toBeUndefined();
			await expect(
				setup(
					'deleteView',
					{ viewId: locator('a'), confirmDeleteView: true },
					{ ...listing, views: [active] },
				).prepare(),
			).rejects.toThrow(/last|only/i);
		});
		it.each([
			['deleteView', {}, /confirm/i],
			['deleteView', { confirmDeleteView: 'true' }, /confirm/i],
			['deleteView', { viewId: locator('a'), confirmDeleteView: true }, /active/i],
			['setActiveView', { viewId: locator('gone') }, /choose|select|available/i],
			['renameView', { viewName: ' overview ' }, /already|name/i],
			['createView', { viewName: ' catalog ' }, /already|name/i],
			['createView', { viewName: ' ' }, /name/i],
			['createView', { viewName: 'Board', viewType: 'kanban' }, /group/i],
			['createView', { viewName: 'Board', viewType: 'kanban', viewGroupColumn: 'price' }, /group/i],
			['createView', { viewName: 'Test', viewType: 'bogus' }, /layout|type/i],
			['createView', { viewName: 'Sorted', viewSortColumn: 'gone' }, /sort/i],
		] as const)('rejects invalid %s before mutation (%#)', async (operation, values, error) => {
			const { prepare, calls } = setup(operation, values);
			await expect(prepare()).rejects.toThrow(error);
			expect(calls.every((c) => c.options.method === 'GET')).toBe(true);
		});
		it.each([
			{ ...listing, views: [active, active] },
			{ ...listing, activeViewId: 'gone' },
			{ ...listing, collectionBlockId: 'different' },
			{ ...listing, views: 'bad' },
		])('stops on an invalid view inventory (%#)', async (data) => {
			await expect(
				setup('deleteView', { confirmDeleteView: true }, data).prepare(),
			).rejects.toThrow(/list|view/i);
		});
	});
}
