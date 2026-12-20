/**
 * CRAFT DOCUMENTS NODE
 * Fully declarative node for Craft Multi-Document API
 * Uses preSend hooks for complex operations like markdown block building
 *
 * Key differences from Daily Notes:
 * - Uses document IDs instead of dates
 * - Has GET /documents endpoint
 * - Space connections additionally expose document organization, folders and tasks
 * - Position uses pageId instead of date
 */
import type { INodeType, INodeTypeDescription } from 'n8n-workflow';
import { NodeConnectionTypes } from 'n8n-workflow';
import { VersionedCraftNode } from '../shared/versionedNode';

// Resource descriptions
import { documentDescription } from './resources/document';
import { taskDescription } from './resources/task';
import { getTasks, searchTasks } from './loadOptions/getTasks';
import { folderDescription } from './resources/folder';
import { folderPicker } from './resources/folder/tree';
import { getFolders, searchFolders } from './loadOptions/getFolders';
import { blockDescription } from './resources/block';
import { connectionOperation } from '../shared/connectionInfo';
import { paragraphSearch } from '../shared/paragraph';
import { withParagraphEditor } from '../shared/paragraphUi';
import { collectionDescription } from './resources/collection';
import { searchDescription } from './resources/search';
import { fileDescription } from './resources/file';
import { guidedUpload, uploadPostReceive } from '../shared/uploadUi';

// Load options methods
import { getDocuments, searchDocuments } from './loadOptions/getDocuments';
import { searchTrashDocuments } from './resources/document/restore';
import { getCollections, searchCollections } from './loadOptions/getCollections';
import { withDocumentLocators } from '../shared/documentUi';
import { getBlocks } from './loadOptions/getBlocks';

// Shared collection field-mapping methods (resource mapper + relation pickers)
import { createViewMethods } from '../shared/collectionViews';
import { createCollectionFieldMethods } from '../shared/collectionMethods';

const viewMethods = createViewMethods('craftDocumentsApi');
const collectionMethods = createCollectionFieldMethods('craftDocumentsApi');

class CraftDocumentsDefinition implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Craft Documents',
		name: 'craftDocuments',
		icon: { light: 'file:../../icons/craft.svg', dark: 'file:../../icons/craft.dark.svg' },
		group: ['transform'],
		version: [1, 2],
		defaultVersion: 2,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Interact with Craft Multi-Document API - manage documents, blocks, collections, and search',
		defaults: { name: 'Craft Documents' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],

		credentials: [
			{
				name: 'craftDocumentsApi',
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
			{
				displayName: 'Connection Scope',
				name: 'connectionScope',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Selected Documents', value: 'selected' },
					{ name: 'All Documents (Space)', value: 'space' },
				],
				default: 'selected',
				description:
					'Match your connection in Craft. Both scopes support collections. Choose All Documents (Space) for folders, tasks and creating, moving or restoring documents.',
				displayOptions: { show: { '@version': [2] } },
			},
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
						description: 'Manage content blocks in documents',
					},
					{
						name: 'Collection',
						value: 'collection',
						description: 'Manage collections (database-like structures)',
					},
					{
						name: 'Document',
						value: 'document',
						description: 'List and manage documents',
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
						description: 'Upload files into documents',
						routing: {
							request: { method: 'POST', url: '/upload' },
							send: { preSend: [guidedUpload('craftDocumentsApi')] },
							output: { postReceive: [uploadPostReceive] },
						},
					},
					{
						name: 'Folder',
						value: 'folder',
						description: 'List, create or move folders and remove empty folders in a Space',
						displayOptions: { show: { connectionScope: ['space'], '@version': [2] } },
					},
					{
						name: 'Task',
						value: 'task',
						description: 'Manage tasks across a Space connection',
						displayOptions: { show: { connectionScope: ['space'], '@version': [2] } },
					},
					{
						name: 'Search',
						value: 'search',
						description: 'Search across documents',
					},
				],
				default: 'document',
			},

			// Spread all resource descriptions
			...documentDescription,
			...folderDescription,
			connectionOperation,
			...taskDescription,
			...withDocumentLocators(withParagraphEditor(blockDescription, 'craftDocumentsApi')),
			...collectionDescription,
			...searchDescription,
			...withDocumentLocators(fileDescription),
		],
	};

	// Methods for dynamic dropdowns
	methods = {
		listSearch: {
			searchParagraphs: paragraphSearch('craftDocumentsApi'),
			searchContentText: paragraphSearch('craftDocumentsApi', 'content'),
			searchPlacementText: paragraphSearch('craftDocumentsApi', 'near'),
			searchCollectionItems: collectionMethods.searchCollectionItems,
			searchCollectionViews: viewMethods.searchCollectionViews,
			searchCollections,
			searchDocuments,
			searchTrashDocuments,
			searchFolders,
			searchFolderParents: folderPicker('parent'),
			searchEmptyFolders: folderPicker('empty'),
			searchTasks,
		},
		loadOptions: {
			getFolders,
			getTasks,
			getDocuments,
			getCollections,
			getBlocks,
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

export class CraftDocuments extends VersionedCraftNode<CraftDocumentsDefinition> {
	constructor() {
		super(new CraftDocumentsDefinition());
	}
}
