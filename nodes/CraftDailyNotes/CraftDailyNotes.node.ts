/**
 * CRAFT DAILY NOTES NODE
 * Fully declarative node for Craft Daily Notes API
 * Uses preSend hooks for complex operations like markdown block building
 */
import type { INodeType, INodeTypeDescription } from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';
import { VersionedCraftNode } from '../shared/versionedNode';

// Resource descriptions
import { blockDescription } from './resources/block';
import { connectionOperation } from '../shared/connectionInfo';
import { paragraphSearch } from '../shared/paragraph';
import { withParagraphEditor } from '../shared/paragraphUi';
import { taskDescription } from './resources/task';
import { collectionDescription } from './resources/collection';
import { searchDescription } from './resources/search';
import { fileDescription } from './resources/file';
import { guidedUpload, uploadPostReceive } from '../shared/uploadUi';

// Load options methods
import { getCollections, searchCollections } from './loadOptions/getCollections';

// Shared collection field-mapping methods (resource mapper + relation pickers)
import { createViewMethods } from '../shared/collectionViews';
import { createCollectionFieldMethods } from '../shared/collectionMethods';

const viewMethods = createViewMethods('craftDailyNotesApi');
const collectionMethods = createCollectionFieldMethods('craftDailyNotesApi');

class CraftDailyNotesDefinition implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Craft Daily Notes',
		name: 'craftDailyNotes',
		icon: { light: 'file:../../icons/craft.svg', dark: 'file:../../icons/craft.dark.svg' },
		group: ['transform'],
		version: [1, 2],
		defaultVersion: 2,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Interact with Craft Daily Notes API - manage blocks, tasks, collections, and search',
		defaults: { name: 'Craft Daily Notes' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],

		credentials: [
			{
				name: 'craftDailyNotesApi',
				required: true,
			},
		],

		// Request defaults - baseURL comes from credentials
		requestDefaults: {
			baseURL: '={{$credentials.apiUrl}}',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
			},
		},

		properties: [
			// Resource selector
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Block',
						value: 'block',
						description: 'Manage content blocks in daily notes',
					},
					{
						name: 'Collection',
						value: 'collection',
						description: 'Manage collections (database-like structures)',
					},
					{
						name: 'Connection',
						value: 'connection',
						description: 'Check the Space name and local date before choosing where to write',
						displayOptions: { show: { '@version': [2] } },
					},
					{
						name: 'File',
						value: 'file',
						description: 'Upload files into daily notes',
						routing: {
							request: { method: 'POST', url: '/upload' },
							send: { preSend: [guidedUpload('craftDailyNotesApi')] },
							output: { postReceive: [uploadPostReceive] },
						},
					},
					{
						name: 'Search',
						value: 'search',
						description: 'Search across daily notes',
					},
					{
						name: 'Task',
						value: 'task',
						description: 'Manage tasks across daily notes',
					},
				],
				default: 'block',
			},

			// Spread all resource descriptions
			...withParagraphEditor(blockDescription, 'craftDailyNotesApi'),
			connectionOperation,
			...taskDescription,
			...collectionDescription,
			...searchDescription,
			...fileDescription,
		],
	};

	// Methods for dynamic dropdowns
	methods = {
		listSearch: {
			searchParagraphs: paragraphSearch('craftDailyNotesApi'),
			searchContentText: paragraphSearch('craftDailyNotesApi', 'content'),
			searchPlacementText: paragraphSearch('craftDailyNotesApi', 'near'),
			searchCollectionItems: collectionMethods.searchCollectionItems,
			searchCollectionViews: viewMethods.searchCollectionViews,
			searchCollections,
		},
		loadOptions: {
			getCollections,
			getMatchColumns: collectionMethods.getMatchColumns,
			getViewGroupColumns: viewMethods.getViewGroupColumns,
			getViewSortColumns: viewMethods.getViewSortColumns,
			getRelationFields: collectionMethods.getRelationFields,
			getRelationTargetItems: collectionMethods.getRelationTargetItems,
		},
		resourceMapping: {
			getCollectionFields: collectionMethods.getCollectionFields,
		},
	};
}

export class CraftDailyNotes extends VersionedCraftNode<CraftDailyNotesDefinition> {
	constructor() {
		super(new CraftDailyNotesDefinition());
	}
}
