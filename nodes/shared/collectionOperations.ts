import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';
import { viewOperations, viewProperties } from './collectionViewUi';
import { createCollectionPreSend } from './collectionMethods';
import { createMatchHandler } from './collectionMatch';
import { collectionLocatorProperties } from './resourceLocator';

/** Preserves the v1 selector and adds matching and view actions to v2. */
export function collectionOperations(credentialName: string): INodeProperties[] {
	const original: INodePropertyOptions[] = [
		{
			name: 'Add Items',
			value: 'addItems',
			action: 'Add items to collection',
			description: 'Add new items to a specific collection',
			routing: {
				request: {
					method: 'POST',
					url: '=/collections/{{encodeURIComponent($parameter.collectionId.value ?? $parameter.collectionId)}}/items',
				},
				send: { preSend: [createCollectionPreSend(credentialName, 'add')] },
			},
		},
		{
			name: 'Delete Items',
			value: 'deleteItems',
			action: 'Delete collection items',
			description: 'Delete items from a collection by their IDs',
			routing: {
				request: {
					method: 'DELETE',
					url: '=/collections/{{encodeURIComponent($parameter.collectionId.value ?? $parameter.collectionId)}}/items',
				},
			},
		},
		{
			name: 'Get Items',
			value: 'getItems',
			action: 'Get collection items',
			description: 'Retrieve all items from a specific collection',
			routing: {
				request: {
					method: 'GET',
					url: '=/collections/{{encodeURIComponent($parameter.collectionId.value ?? $parameter.collectionId)}}/items',
				},
			},
		},
		{
			name: 'Get Schema',
			value: 'getSchema',
			action: 'Get collection schema',
			description: 'Get the schema for a collection by its ID',
			routing: {
				request: {
					method: 'GET',
					url: '=/collections/{{encodeURIComponent($parameter.collectionId.value ?? $parameter.collectionId)}}/schema',
				},
			},
		},
		{
			name: 'List',
			value: 'list',
			action: 'List all collections',
			description:
				credentialName === 'craftDocumentsApi'
					? 'Retrieve all collections across documents'
					: 'Retrieve all collections across daily notes',
			routing: {
				request: {
					method: 'GET',
					url: '/collections',
				},
			},
		},
		{
			name: 'Update Items',
			value: 'updateItems',
			action: 'Update collection items',
			description: 'Update existing items in a collection',
			routing: {
				request: {
					method: 'PUT',
					url: '=/collections/{{encodeURIComponent($parameter.collectionId.value ?? $parameter.collectionId)}}/items',
				},
				send: { preSend: [createCollectionPreSend(credentialName, 'update')] },
			},
		},
	];
	const upsert: INodePropertyOptions = {
		name: 'Add or Update Item',
		value: 'upsertItem',
		action: 'Add or update a collection item',
		description:
			'Preview changes by matching a title or a unique text or number field, then optionally save',
		routing: {
			request: {
				method: 'GET',
				url: '=/collections/{{encodeURIComponent($parameter.collectionId.value ?? $parameter.collectionId)}}/items',
				qs: { maxDepth: 0 },
			},
			output: { postReceive: [createMatchHandler(credentialName)] },
		},
	};
	const extended = [...original, upsert, ...viewOperations(credentialName)].sort((a, b) =>
		a.name.localeCompare(b.name, 'en'),
	);
	const show = { resource: ['collection'], operation: ['upsertItem'], '@version': [2] };
	return [
		...[1, 2].map(
			(version): INodeProperties => ({
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['collection'], '@version': [version] } },
				options: version === 1 ? original : extended,
				// eslint-disable-next-line n8n-nodes-base/node-param-default-wrong-for-options -- Both versioned lists include the existing default List action.
				default: 'list',
			}),
		),
		...viewProperties,
		...collectionLocatorProperties({ show }).filter((p) => p.type === 'resourceLocator'),
		{
			displayName: 'Match Column Name or ID',
			name: 'matchColumn',
			type: 'options',
			// eslint-disable-next-line n8n-nodes-base/node-param-default-wrong-for-options -- Every valid collection exposes a title with this stable option value.
			default: 'title',
			required: true,
			typeOptions: {
				loadOptionsMethod: 'getMatchColumns',
				loadOptionsDependsOn: ['collectionId.value'],
			},
			description:
				'Pick a unique column. Enter its value and the title under Fields. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			displayOptions: { show },
		},
		{
			displayName: 'Write Changes',
			name: 'writeChanges',
			type: 'boolean',
			default: false,
			noDataExpression: true,
			description:
				'Whether to save changes in Craft. Leave off to preview. For multiple inputs, use Loop Over Items with Batch Size 1.',
			displayOptions: { show },
		},
	];
}
