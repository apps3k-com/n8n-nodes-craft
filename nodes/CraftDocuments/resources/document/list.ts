/**
 * DOCUMENT LIST OPERATION
 * GET /documents - List all accessible documents
 */
import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeProperties,
} from 'n8n-workflow';
import { craftDate } from '../../../shared/craftDate';
import { visibleDocuments } from '../../shared/documentLink';

const showOnlyForDocumentList = { operation: ['list'], resource: ['document'] };
const showOnlyForSpaceDocumentList = {
	...showOnlyForDocumentList,
	connectionScope: ['space'],
	'@version': [2],
};

const dates = {
	createdDate: 'Created',
	lastModifiedDate: 'Last Modified',
	dailyNoteDate: 'Daily Note',
};
const boundaries = { Gte: 'From', Lte: 'Through' };

/** Leave mixed relative and absolute comparisons to the space's own calendar. */
function reversed(from: string, through: string): boolean {
	const days = ['yesterday', 'today', 'tomorrow'];
	if (days.includes(from) || days.includes(through))
		return (
			days.includes(from) && days.includes(through) && days.indexOf(from) > days.indexOf(through)
		);
	return from > through;
}

/** Send only documented date fields. The lower and upper bounds are inclusive. */
export async function listDateFilters(
	this: IExecuteSingleFunctions,
	request: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const input = this.getNodeParameter('dateFilters', {}) as IDataObject;
	const query: IDataObject = {};
	for (const [prefix, label] of Object.entries(dates)) {
		for (const [bound, text] of Object.entries(boundaries)) {
			const name = prefix + bound;
			const value = input[name];
			if (value == null || (typeof value === 'string' && !value.trim())) continue;
			if (prefix === 'dailyNoteDate' && this.getNodeParameter('location', '') !== 'daily_notes')
				throw new Error('Choose Daily Notes under Location or remove the Daily Note date filters.');
			query[name] = craftDate(value, label + ' ' + text);
		}
		const from = query[prefix + 'Gte'],
			through = query[prefix + 'Lte'];
		if (typeof from === 'string' && typeof through === 'string' && reversed(from, through))
			throw new Error(label + ' Through cannot be earlier than ' + label + ' From.');
	}
	if (Object.keys(query).length) request.qs = { ...request.qs, ...query };
	return request;
}

/** Keep the explicit Trash location and the default List response intact. */
export async function filterListedDocuments(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	if (
		this.getNodeParameter('hideTrash', false) !== true ||
		this.getNodeParameter('location', '') === 'trash'
	)
		return items;
	if (items.length !== 1) throw new Error('Expected one document list from Craft.');
	const item = items[0];
	return [
		{ ...item, json: { ...item.json, items: await visibleDocuments(this, item.json.items) } },
	];
}

export const documentListDescription: INodeProperties[] = [
	// Options collection for document list parameters
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add Option',
		default: {},
		displayOptions: { show: showOnlyForDocumentList },
		options: [
			{
				displayName: 'Fetch Metadata',
				name: 'fetchMetadata',
				type: 'boolean',
				default: false,
				description:
					'Whether to include metadata (lastModifiedAt, createdAt, clickableLink) in the response',
				routing: {
					send: {
						type: 'query',
						property: 'fetchMetadata',
					},
				},
			},
		],
	},
	{
		displayName: 'Location',
		name: 'location',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'All Locations', value: '' },
			{ name: 'Daily Notes', value: 'daily_notes' },
			{ name: 'Templates', value: 'templates' },
			{ name: 'Trash', value: 'trash' },
			{ name: 'Unsorted', value: 'unsorted' },
		],
		default: '',
		description: 'Filter by a built-in location. Use All Locations to optionally choose a folder.',
		displayOptions: { show: showOnlyForSpaceDocumentList },
		routing: { send: { type: 'query', property: 'location', value: '={{ $value || undefined }}' } },
	},
	{
		displayName: 'Folder',
		name: 'folderId',
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		description: 'Optionally filter by a folder. Folders include their subfolders.',
		displayOptions: { show: { ...showOnlyForSpaceDocumentList, location: [''] } },
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				placeholder: 'Select a folder...',
				typeOptions: { searchListMethod: 'searchFolders', searchable: true },
			},
			{ displayName: 'ID', name: 'id', type: 'string', placeholder: 'Enter folder ID' },
		],
		routing: {
			send: {
				type: 'query',
				property: 'folderId',
				value: '={{ typeof $value === "object" ? $value.value : $value || undefined }}',
			},
		},
	},
	{
		displayName: 'Date Filters',
		name: 'dateFilters',
		type: 'collection',
		default: {},
		placeholder: 'Add Date Filter',
		displayOptions: { show: showOnlyForSpaceDocumentList },
		description:
			'Include both boundary dates. Choose Daily Notes under Location to filter by the date of the note itself.',
		options: Object.entries(dates).flatMap(([prefix, label]) =>
			Object.entries(boundaries).map(([bound, text]) => ({
				displayName: label + ' ' + text,
				name: prefix + bound,
				type: 'string' as const,
				default: '',
				placeholder: 'today, yesterday or YYYY-MM-DD',
				description: 'Include this day and ' + (bound === 'Gte' ? 'later' : 'earlier') + ' days',
			})),
		),
	},
	{
		displayName: 'Hide Trash',
		name: 'hideTrash',
		type: 'boolean',
		default: false,
		displayOptions: { show: showOnlyForSpaceDocumentList, hide: { location: ['trash'] } },
		description: 'Whether to check the Trash list and remove deleted documents from your results',
	},
];
