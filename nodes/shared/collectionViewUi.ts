import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';
import { createViewPreSend } from './collectionViews';
import { collectionLocatorProperties } from './resourceLocator';

const viewListUrl =
	'=/collections/{{encodeURIComponent($parameter.collectionId.value ?? $parameter.collectionId)}}/views';

/** Keeps collection view routes separate from the operations that modify rows. */
export function viewOperations(credentialName: string): INodePropertyOptions[] {
	return [
		{
			name: 'Create View',
			value: 'createView',
			action: 'Create a collection view',
			description: 'Save a table, gallery or Kanban layout in Craft',
			routing: {
				request: { method: 'POST', url: viewListUrl },
				send: { preSend: [createViewPreSend(credentialName, 'createView')] },
			},
		},
		{
			name: 'Delete View',
			value: 'deleteView',
			action: 'Delete a collection view',
			description: 'Remove a confirmed inactive view and keep the rows',
			routing: {
				request: { method: 'DELETE', url: viewListUrl },
				send: { preSend: [createViewPreSend(credentialName, 'deleteView')] },
			},
		},
		{
			name: 'List Views',
			value: 'listViews',
			action: 'List collection views',
			description: 'See saved layouts and the active view. Use Get Items for rows.',
			routing: { request: { method: 'GET', url: viewListUrl } },
		},
		{
			name: 'Rename View',
			value: 'renameView',
			action: 'Rename a collection view',
			description: 'Change only the name of a stored view',
			routing: {
				request: { method: 'PUT', url: viewListUrl },
				send: { preSend: [createViewPreSend(credentialName, 'renameView')] },
			},
		},
		{
			name: 'Set Active View',
			value: 'setActiveView',
			action: 'Set the active collection view',
			description: 'Choose the active layout for this collection in Craft',
			routing: {
				request: { method: 'PUT', url: viewListUrl },
				send: { preSend: [createViewPreSend(credentialName, 'setActiveView')] },
			},
		},
	];
}

/** Creates one display condition for the selected collection view operations. */
function visible(...operation: string[]) {
	return { show: { resource: ['collection'], operation, '@version': [2] } };
}

const create = visible('createView');
const depends = ['collectionId.value'];

export const viewProperties: INodeProperties[] = [
	...collectionLocatorProperties(
		visible('listViews', 'createView', 'renameView', 'setActiveView', 'deleteView'),
	).filter((p) => p.type === 'resourceLocator'),
	{
		displayName: 'View',
		name: 'viewId',
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: true,
		description: 'Choose a stored view or enter the ID from List Views',
		typeOptions: { loadOptionsDependsOn: depends },
		displayOptions: visible('renameView', 'setActiveView', 'deleteView'),
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				typeOptions: {
					searchListMethod: 'searchCollectionViews',
					searchable: true,
					searchFilterRequired: false,
				},
			},
			{ displayName: 'ID', name: 'id', type: 'string', placeholder: 'Enter view ID' },
		],
	},
	{
		displayName: 'View Name',
		name: 'viewName',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. Stock Overview',
		description: 'Enter a unique name for this view in Craft',
		displayOptions: visible('createView', 'renameView'),
	},
	{
		displayName: 'Layout',
		name: 'viewType',
		type: 'options',
		default: 'table',
		options: [
			{ name: 'Gallery', value: 'gallery', description: 'Show rows as cards' },
			{ name: 'Kanban', value: 'kanban', description: 'Group cards into columns' },
			{ name: 'Table', value: 'table', description: 'Show rows and columns' },
		],
		displayOptions: create,
	},
	{
		displayName: 'Group By Column Name or ID',
		name: 'viewGroupColumn',
		type: 'options',
		default: '',
		required: true,
		typeOptions: { loadOptionsMethod: 'getViewGroupColumns', loadOptionsDependsOn: depends },
		description:
			'Select one grouping field for your board. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		displayOptions: { show: { ...create.show, viewType: ['kanban'] } },
	},
	{
		displayName: 'Sort By Column Name or ID',
		name: 'viewSortColumn',
		type: 'options',
		default: '',
		typeOptions: { loadOptionsMethod: 'getViewSortColumns', loadOptionsDependsOn: depends },
		description:
			'Choose None to keep the default order. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		displayOptions: create,
	},
	{
		displayName: 'Descending',
		name: 'viewDescending',
		type: 'boolean',
		default: false,
		description: 'Whether to sort from high to low or Z to A',
		displayOptions: { show: create.show, hide: { viewSortColumn: [''] } },
	},
	{
		displayName: 'Confirm Delete View',
		name: 'confirmDeleteView',
		type: 'boolean',
		default: false,
		noDataExpression: true,
		description:
			'Whether to delete this saved layout. Only inactive views can be removed. The collection keeps its rows.',
		displayOptions: visible('deleteView'),
	},
];
