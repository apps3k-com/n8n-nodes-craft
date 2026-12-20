import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';
import { viewOperations, viewProperties } from './collectionViewUi';
import { createCollectionFields, createCollectionOption } from './collectionCreateUi';
import { createCollectionPreSend } from './collectionMethods';
import { createMatchHandler } from './collectionMatch';
import { createSyncHandler } from './collectionSync';
import { MAX_SYNC_ROWS } from './collectionTable';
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
	const sync: INodePropertyOptions = {
		name: 'Sync Items',
		value: 'syncItems',
		action: 'Sync a list of collection items',
		description:
			'Compare up to 50 spreadsheet rows or a list from a previous step. Review changes before saving.',
		routing: {
			request: {
				method: 'GET',
				url: '=/collections/{{encodeURIComponent($parameter.collectionId.value ?? $parameter.collectionId)}}/schema',
				qs: { format: 'schema' },
			},
			output: { postReceive: [createSyncHandler(credentialName)] },
		},
	};
	const extended = [
		...original,
		upsert,
		sync,
		createCollectionOption(credentialName),
		...viewOperations(credentialName),
	].sort((a, b) => a.name.localeCompare(b.name, 'en'));
	const show = {
		resource: ['collection'],
		operation: ['upsertItem', 'syncItems'],
		'@version': [2],
	};
	const syncOnly = { ...show, operation: ['syncItems'] };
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
		...createCollectionFields(credentialName),
		...collectionLocatorProperties({ show }).filter((p) => p.type === 'resourceLocator'),
		{
			displayName: 'Row Source',
			name: 'rowSource',
			type: 'options',
			noDataExpression: true,
			default: 'paste',
			options: [
				{
					name: 'Paste Rows',
					value: 'paste',
					description: 'Paste cells copied from a spreadsheet, including column names',
				},
				{
					name: 'List From Previous Step',
					value: 'input',
					description: 'Use a single item with a list of rows from Aggregate or another node',
				},
				{
					name: 'Show Column Names',
					value: 'columns',
					description: 'Get a header and supported options. This choice never writes.',
				},
			],
			displayOptions: { show: syncOnly },
		},
		{
			displayName: 'Rows',
			name: 'pastedRows',
			type: 'string',
			typeOptions: { rows: 6 },
			default: '',
			required: true,
			placeholder: 'Plant\tCount\nMint\t2\nSage\t4',
			description:
				'Copy the headings and up to 50 rows including the title. Use tabs between columns. For checkboxes use Yes or No. Enter all desired choices on separate lines in one cell. Empty cells keep saved values.',
			displayOptions: { show: { ...syncOnly, rowSource: ['paste'] } },
		},
		{
			displayName: 'List Field',
			name: 'listField',
			type: 'string',
			default: 'data',
			required: true,
			description:
				'Use Aggregate to collect rows in a list called data. Match field names to Craft columns. Pass checkboxes as true or false and multiple choices as a list of option names.',
			displayOptions: { show: { ...syncOnly, rowSource: ['input'] } },
		},
		{
			displayName: 'Decimal Separator',
			name: 'decimalSeparator',
			type: 'options',
			default: 'point',
			noDataExpression: true,
			options: [
				{ name: 'Point (1.25)', value: 'point' },
				{ name: 'Comma (1,25)', value: 'comma' },
			],
			description:
				'Choose the decimal mark used in your text. Omit thousands separators. Numeric fields from previous steps already contain numbers.',
			displayOptions: { show: { ...syncOnly, rowSource: ['paste', 'input'] } },
		},
		...matchControls(false),
		...matchControls(true),
	];
}

/** Share column options but keep a separate write switch for each operation. */
function matchControls(sync: boolean): INodeProperties[] {
	const compare = {
		show: {
			resource: ['collection'],
			'@version': [2],
			operation: [sync ? 'syncItems' : 'upsertItem'],
			...(sync ? { rowSource: ['paste', 'input'] } : {}),
		},
	};
	return [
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
				'Pick a unique column. Include its value and the title in every row. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
			displayOptions: compare,
		},
		...(sync
			? [
					{
						displayName: 'Write Limit',
						name: 'writeLimit',
						type: 'number' as const,
						typeOptions: { minValue: 1, maxValue: MAX_SYNC_ROWS },
						default: 10,
						noDataExpression: true,
						description:
							'Maximum number of rows to create or update. If the total exceeds this limit the entire save stops. Previews still show all proposed changes.',
						displayOptions: compare,
					},
				]
			: []),
		{
			displayName: 'Write Changes',
			name: sync ? 'writeSync' : 'writeChanges',
			type: 'boolean',
			default: false,
			noDataExpression: true,
			description:
				'Whether to save changes in Craft. Leave off to preview first. Send only one input item to this step.',
			displayOptions: compare,
		},
	];
}
