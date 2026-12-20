import type { INodeProperties } from 'n8n-workflow';
import { placementFields, placementOptions } from '../../../shared/contentUi';
import { createBlockInsert } from '../../../shared/blockPosition';

const showOnlyForBlockInsert = { operation: ['insert'], resource: ['block'] };

export const blockInsertPreSend = createBlockInsert('pageId');

export const blockInsertDescription: INodeProperties[] = [
	// Target Document/Page ID - REQUIRED
	{
		displayName: 'Target Document Name or ID',
		name: 'targetPageId',
		type: 'options',
		typeOptions: {
			loadOptionsMethod: 'getDocuments',
		},
		default: '',
		required: true,
		description:
			'Select a document to insert into. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
		displayOptions: { show: { ...showOnlyForBlockInsert, positionType: ['start', 'end'] } },
	},

	// Markdown Content - main input field
	{
		displayName: 'Markdown Content',
		name: 'markdownContent',
		type: 'string',
		typeOptions: {
			rows: 10,
		},
		default: '',
		required: true,
		placeholder:
			'# Meeting Notes\n\n- Discussed timeline\n- Assigned tasks\n\n```javascript\nconsole.log("code blocks work too!");\n```\n\nNext steps...',
		description:
			'Paste markdown content. Craft API automatically parses it into proper blocks (headers, code, lists, etc.).',
		displayOptions: { show: showOnlyForBlockInsert },
	},

	// Position Type
	{
		displayName: 'Insert Position',
		name: 'positionType',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'End of Document', value: 'end' },
			{ name: 'Start of Document', value: 'start' },
			{ name: 'Before Block', value: 'before' },
			{ name: 'After Block', value: 'after' },
			...placementOptions,
		],
		default: 'end',
		description: 'Where to insert the content in the document',
		displayOptions: { show: showOnlyForBlockInsert },
	},

	...placementFields('craftDocumentsApi', 'insert'),
	// Reference Block ID (only for before/after)
	{
		displayName: 'Reference Block ID',
		name: 'referenceBlockId',
		required: true,
		type: 'string',
		default: '',
		placeholder: 'Block UUID',
		description: 'The block ID to position relative to (required for before/after)',
		displayOptions: {
			show: {
				...showOnlyForBlockInsert,
				positionType: ['before', 'after'],
			},
		},
	},
];
