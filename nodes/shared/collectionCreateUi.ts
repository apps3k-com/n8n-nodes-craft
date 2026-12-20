import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';
import { columnTypes, createCollection, prepareCollection } from './collectionCreate';

const displayOptions = {
	show: { resource: ['collection'], operation: ['createCollection'], '@version': [2] },
};

/** Use a GET route for both the preview and the explicit, single-input save. */
export function createCollectionOption(credential: string): INodePropertyOptions {
	return {
		name: 'Create Collection',
		value: 'createCollection',
		action: 'Create a collection',
		description:
			'Design a new table with up to 20 extra columns and check the preview before saving',
		routing: {
			request: { method: 'GET', url: '/blocks' },
			send: { preSend: [prepareCollection(credential)] },
			output: { postReceive: [createCollection(credential)] },
		},
	};
}

/** Choose a document by title or link, or identify an existing daily note by date. */
export function createCollectionFields(credential: string): INodeProperties[] {
	const target: INodeProperties =
		credential === 'craftDailyNotesApi'
			? {
					displayName: 'Daily Note Date',
					name: 'collectionDate',
					type: 'string',
					required: true,
					default: 'today',
					displayOptions,
					description:
						'Choose an existing daily note. Use today, tomorrow, yesterday or a date in YYYY-MM-DD format.',
				}
			: {
					displayName: 'Document',
					name: 'collectionDocument',
					type: 'resourceLocator',
					required: true,
					default: { mode: 'list', value: '' },
					displayOptions,
					description: 'Choose the document that should contain the new table',
					typeOptions: { loadOptionsDependsOn: ['connectionScope'] },
					modes: [
						{
							displayName: 'From List',
							name: 'list',
							type: 'list',
							placeholder: 'Search by title or paste a Craft link...',
							typeOptions: { searchListMethod: 'searchDocuments', searchable: true },
						},
						{ displayName: 'By ID', name: 'id', type: 'string' },
					],
				};
	return [
		target,
		{
			displayName: 'Position',
			name: 'tablePosition',
			type: 'options',
			default: 'end',
			noDataExpression: true,
			displayOptions,
			options: [
				{ name: 'End', value: 'end', description: 'Below the existing content' },
				{ name: 'Start', value: 'start', description: 'Above the existing content' },
			],
		},
		{
			displayName: 'Collection Name',
			name: 'tableName',
			type: 'string',
			required: true,
			default: '',
			placeholder: 'e.g. Herbs',
			displayOptions,
			description: 'Give the new table a unique name on this page',
		},
		{
			displayName: 'Title Column',
			name: 'titleColumn',
			type: 'string',
			required: true,
			default: 'Title',
			placeholder: 'e.g. Plant',
			displayOptions,
			description: 'Name the first column. It will hold the title of each row.',
		},
		{
			displayName: 'Extra Columns',
			name: 'newColumns',
			type: 'fixedCollection',
			typeOptions: { multipleValues: true, sortable: true },
			placeholder: 'Add Column',
			default: {},
			displayOptions,
			description:
				'Add up to 20 columns. Use each column name only once, including the title column.',
			options: [
				{
					displayName: 'Column',
					name: 'column',
					values: [
						{
							displayName: 'Column Name',
							name: 'name',
							type: 'string',
							default: '',
							required: true,
							placeholder: 'e.g. Pots',
						},
						{
							displayName: 'Column Type',
							name: 'type',
							type: 'options',
							options: columnTypes,
							default: 'text',
							noDataExpression: true,
						},
						{
							displayName: 'Choices',
							name: 'choices',
							type: 'string',
							default: '',
							required: true,
							description: 'Enter one choice per line. Each must have a different name.',
							placeholder: 'Spring\nSummer\nAutumn',
							typeOptions: { rows: 4 },
							displayOptions: { show: { type: ['singleSelect', 'multiSelect'] } },
						},
					],
				},
			],
		},
		{
			displayName: 'Write Changes',
			name: 'writeCollection',
			type: 'boolean',
			default: false,
			noDataExpression: true,
			displayOptions,
			description:
				'Whether to create this new table. Leave off and run the step first to check the destination, names and column types.',
		},
	];
}
