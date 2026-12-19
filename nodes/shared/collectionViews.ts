import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	INodeListSearchResult,
	INodePropertyOptions,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import type { CraftCollectionSchema } from './collectionMapping';
import { craftRequest } from './craftRequest';
import { fetchSchema, getCollectionId } from './collectionMethods';
import { resolveResourceId } from './resourceLocator';

type ViewAction = 'createView' | 'renameView' | 'setActiveView' | 'deleteView';
type Context = ILoadOptionsFunctions | IExecuteSingleFunctions;
interface StoredView {
	id: string;
	name: string;
	type: string;
	isActive: boolean;
}
const groupable = new Set(['text', 'singleSelect', 'multiSelect', 'blockLink', 'relation', 'date']);

/** Lists the title and eligible columns using the same API keys as the mapper. */
function viewColumns(schema: CraftCollectionSchema, group: boolean): INodePropertyOptions[] {
	const title = schema.contentPropDetails;
	return [
		...(title?.key ? [{ name: (title.name || 'Name') + ' (Title)', value: title.key }] : []),
		...schema.properties
			.filter((p) => !group || groupable.has(p.type))
			.map((p) => ({ name: p.name, value: p.key })),
	];
}

/** Refuses stale or ambiguous targets before offering a choice or writing a view. */
async function readViews(ctx: Context, credentialName: string, id: string): Promise<StoredView[]> {
	const response = await craftRequest(
		ctx,
		credentialName,
		'/collections/' + encodeURIComponent(id) + '/views',
		{ method: 'GET' },
	);
	const views = response?.views;
	const invalid = 'Craft returned an incomplete view list. Refresh the collection and try again.';
	if (
		!Array.isArray(views) ||
		response.collectionBlockId !== id ||
		response.hasMore ||
		response.nextCursor
	)
		throw new Error(invalid);
	const ids = new Set<string>();
	const result: StoredView[] = [];
	for (const raw of views) {
		const view = raw as unknown as StoredView;
		if (
			!view ||
			typeof view.id !== 'string' ||
			!view.id.trim() ||
			view.id === '.' ||
			view.id === '..' ||
			ids.has(view.id) ||
			typeof view.name !== 'string' ||
			typeof view.type !== 'string' ||
			view.isActive !== (view.id === response.activeViewId)
		)
			throw new Error(invalid);
		ids.add(view.id);
		result.push(view);
	}
	if (result.length && !result.some((v) => v.isActive)) throw new Error(invalid);
	return result;
}

/** Creates the dropdowns for a single credential type. No collection items are fetched. */
export function createViewMethods(credentialName: string) {
	return {
		/** Finds the stored view by name or ID, marking the currently active layout. */
		async searchCollectionViews(
			this: ILoadOptionsFunctions,
			query?: string,
		): Promise<INodeListSearchResult> {
			const id = getCollectionId(this);
			if (!id) return { results: [] };
			const views = await readViews(this, credentialName, id);
			const term = query?.trim().toLowerCase() ?? '';
			return {
				results: views
					.filter((v) => (v.name + ' ' + v.type + ' ' + v.id).toLowerCase().includes(term))
					.map((v) => ({
						name: v.name + ' (' + v.type + (v.isActive ? ', active' : '') + ')',
						value: v.id,
						description: v.id,
					})),
			};
		},
		/** Lists columns that Craft supports for Kanban grouping. */
		async getViewGroupColumns(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
			const id = getCollectionId(this);
			return id ? viewColumns(await fetchSchema(this, credentialName, id), true) : [];
		},
		/** Lists optional sort fields for a new view. */
		async getViewSortColumns(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
			const id = getCollectionId(this);
			return [
				{ name: 'None', value: '' },
				...(id ? viewColumns(await fetchSchema(this, credentialName, id), false) : []),
			];
		},
	};
}

/** Builds only the settings requested for a new view, ignoring hidden controls. */
async function newView(
	ctx: IExecuteSingleFunctions,
	credentialName: string,
	id: string,
	name: string,
): Promise<IDataObject> {
	const type = ctx.getNodeParameter('viewType', 'table');
	if (type !== 'table' && type !== 'gallery' && type !== 'kanban')
		throw new Error('Choose a view layout.');
	const view: IDataObject = { name, type };
	const sort = ctx.getNodeParameter('viewSortColumn', '');
	if (type === 'kanban' || sort) {
		const schema = await fetchSchema(ctx, credentialName, id);
		if (type === 'kanban') {
			const group = ctx.getNodeParameter('viewGroupColumn', '');
			if (!group || !viewColumns(schema, true).some((f) => f.value === group))
				throw new Error('Choose a supported Group By column for the Kanban board.');
			view.groupBy = [{ property: group as string, ascending: true }];
		}
		if (sort) {
			if (!viewColumns(schema, false).some((f) => f.value === sort))
				throw new Error('Choose a current Sort By column or select None.');
			view.sortBy = [
				{
					property: sort as string,
					ascending: ctx.getNodeParameter('viewDescending', false) !== true,
				},
			];
		}
	}
	return view;
}

/** Validates the live target and builds a minimal request without copying unrelated layout settings. */
export function createViewPreSend(credentialName: string, action: ViewAction) {
	return async function (
		this: IExecuteSingleFunctions,
		request: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		const id = getCollectionId(this);
		if (!id) throw new NodeOperationError(this.getNode(), 'Choose a collection first.');
		if (this.getExecuteData().data.main?.[0]?.length !== 1)
			throw new NodeOperationError(
				this.getNode(),
				'Send one view change at a time. Use Loop Over Items with Batch Size 1.',
			);
		if (action === 'deleteView' && this.getNodeParameter('confirmDeleteView', false) !== true)
			throw new NodeOperationError(
				this.getNode(),
				'Review the selected view and turn on Confirm Delete View.',
			);
		const base = '/collections/' + encodeURIComponent(id);
		const views = await readViews(this, credentialName, id);
		const selected = resolveResourceId(this.getNodeParameter('viewId', ''));
		const current = action === 'createView' ? undefined : views.find((v) => v.id === selected);
		if (action !== 'createView' && !current)
			throw new NodeOperationError(
				this.getNode(),
				'Choose a view that is still available in this collection.',
			);
		if (action === 'setActiveView') {
			request.url = base + '/active-view';
			request.body = { viewId: selected };
			return request;
		}
		request.url = base + '/views' + (current ? '/' + encodeURIComponent(current.id) : '');
		if (action === 'deleteView') {
			if (views.length < 2)
				throw new NodeOperationError(
					this.getNode(),
					'Keep at least one view. The last view cannot be deleted.',
				);
			if (current?.isActive)
				throw new NodeOperationError(
					this.getNode(),
					'This view is active. Set a different active view before deleting it.',
				);
			delete request.body;
			return request;
		}
		const input = this.getNodeParameter('viewName', '');
		const name = typeof input === 'string' ? input.trim() : '';
		if (!name) throw new NodeOperationError(this.getNode(), 'Enter a view name.');
		if (
			views.some((v) => v.id !== current?.id && v.name.trim().toLowerCase() === name.toLowerCase())
		)
			throw new NodeOperationError(
				this.getNode(),
				'A view with this name already exists. Choose a different name.',
			);
		request.body = {
			view: action === 'renameView' ? { name } : await newView(this, credentialName, id, name),
		};
		return request;
	};
}
