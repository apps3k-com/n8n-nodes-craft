import type { IDisplayOptions, INodeProperties, INodePropertyOptions } from 'n8n-workflow';
import { contentAction, contentRead, type ContentAction } from './contentActions';
import { languageField, styleField } from './contentLines';
import type { ParagraphCredential } from './paragraph';

export const placementOptions: INodePropertyOptions[] = [
	{
		name: 'Before Selected Text',
		value: 'beforeText',
		displayOptions: { show: { '@version': [2] } },
	},
	{
		name: 'After Selected Text',
		value: 'afterText',
		displayOptions: { show: { '@version': [2] } },
	},
];

/** Select the existing parent independently of a stale or hidden page, sibling or day. */
export function contentParent(
	credential: ParagraphCredential,
	prefix: 'paragraph' | 'near',
	displayOptions: IDisplayOptions,
): INodeProperties {
	return credential === 'craftDailyNotesApi'
		? {
				displayName: 'Daily Note Date',
				name: prefix + 'Date',
				type: 'string',
				required: true,
				default: 'today',
				description:
					'Use an existing note. Enter today, yesterday, tomorrow or a date in YYYY-MM-DD format.',
				displayOptions,
			}
		: {
				displayName: 'Document',
				name: prefix + 'Document',
				type: 'resourceLocator',
				required: true,
				default: { mode: 'list', value: '' },
				description: 'Choose an existing document to work in',
				displayOptions,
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
}

/** Limit relative targets to the current page. No raw ID mode can bypass the saved revision. */
function textPicker(
	credential: ParagraphCredential,
	near: boolean,
	displayOptions: IDisplayOptions,
): INodeProperties {
	const prefix = near ? 'near' : 'paragraph';
	return {
		displayName: 'Selected Text',
		name: near ? 'nearText' : 'anchorText',
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: true,
		displayOptions,
		description:
			'Search for words in a top-level heading or text line. Use its position number to tell similar results apart.',
		typeOptions: {
			loadOptionsDependsOn:
				credential === 'craftDailyNotesApi'
					? [prefix + 'Date']
					: ['connectionScope', prefix + 'Document.value'],
		},
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				placeholder: 'Search the page by text...',
				typeOptions: {
					searchListMethod: near ? 'searchPlacementText' : 'searchContentText',
					searchable: true,
				},
			},
		],
	};
}

/** Reuse the same relative placement controls in both upload entry points and Markdown insert. */
export function placementFields(
	credential: ParagraphCredential,
	operation: 'insert' | 'upload',
): INodeProperties[] {
	const upload = operation === 'upload';
	const displayOptions = {
		show: {
			resource: upload ? ['file', 'block'] : ['block'],
			operation: [operation],
			'@version': [2],
			[upload ? 'position' : 'positionType']: ['beforeText', 'afterText'],
		},
	};
	return [
		contentParent(credential, 'near', displayOptions),
		textPicker(credential, true, displayOptions),
	];
}

/** Expose all guided writes as read-first operations. */
export function contentActions(credential: ParagraphCredential): INodePropertyOptions[] {
	/** Build a separate hook for each action so hidden operation values cannot redirect a write. */
	const action = (
		name: string,
		value: ContentAction,
		label: string,
		description: string,
	): INodePropertyOptions => ({
		name,
		value,
		action: label,
		description,
		routing: {
			request: { method: 'GET', url: '/blocks' },
			send: { preSend: [contentRead(credential)] },
			output: { postReceive: [contentAction(credential, value)] },
		},
	});
	return [
		action(
			'Add Content',
			'addContent',
			'Add content by style',
			'Arrange headings, paragraphs, lists and more without writing Markdown',
		),
		action(
			'Add Comment',
			'addComment',
			'Add a comment to selected text',
			'Preview a comment on a heading or text line before posting it',
		),
		action(
			'Move Paragraph',
			'moveParagraph',
			'Move a paragraph on the same page',
			'Choose one plain paragraph and preview its new position',
		),
		action(
			'Delete Paragraph',
			'deleteParagraph',
			'Delete a plain paragraph',
			'Preview one standalone paragraph and confirm its text before deleting it',
		),
	];
}

/** Keep the preview switches separate so changing the action cannot opt into a different write. */
export function contentFields(credential: ParagraphCredential): INodeProperties[] {
	/** Keep v1 selectors and saved values intact. */
	const show = (...operation: ContentAction[]) => ({
		resource: ['block'],
		operation,
		'@version': [2],
	});
	/** Build the per-action manual switch after the fields it authorizes. */
	const toggle = (operation: ContentAction, name: string, change: string): INodeProperties => ({
		displayName: 'Write Changes',
		name,
		type: 'boolean',
		default: false,
		noDataExpression: true,
		description:
			'Whether to ' + change + '. Leave off and run this step first to check the preview.',
		displayOptions: { show: show(operation) },
	});
	return [
		{
			displayName: 'Position',
			name: 'contentPosition',
			type: 'options',
			default: 'end',
			noDataExpression: true,
			displayOptions: { show: show('addContent', 'moveParagraph') },
			options: [
				{ name: 'End of Page', value: 'end' },
				{ name: 'Start of Page', value: 'start' },
				{ name: 'Before Selected Text', value: 'before' },
				{ name: 'After Selected Text', value: 'after' },
			],
		},
		textPicker(credential, false, {
			show: { ...show('addContent', 'moveParagraph'), contentPosition: ['before', 'after'] },
		}),
		textPicker(credential, false, { show: show('addComment') }),
		{
			displayName: 'Content',
			name: 'contentLines',
			type: 'fixedCollection',
			default: {},
			required: true,
			placeholder: 'Add Line',
			description:
				'Add 1 to 20 lines in order. Drag a line to move it. Text is used literally, including Markdown punctuation.',
			typeOptions: { multipleValues: true, sortable: true },
			displayOptions: { show: show('addContent') },
			options: [
				{
					name: 'line',
					displayName: 'Line',
					values: [
						styleField,
						{
							displayName: 'Text',
							name: 'text',
							type: 'string',
							default: '',
							required: true,
							displayOptions: { hide: { kind: ['line'] } },
							typeOptions: { rows: 3 },
							description: 'Enter one line of text. Only Code Block accepts multiple lines.',
						},
						languageField,
					],
				},
			],
		},
		{
			displayName: 'Comment',
			name: 'commentText',
			type: 'string',
			default: '',
			required: true,
			displayOptions: { show: show('addComment') },
			description:
				'Enter one line. An identical comment on this line is skipped. Posting may notify other people in Craft.',
		},
		toggle('addContent', 'writeContent', 'add the lines at the chosen position'),
		toggle('addComment', 'writeComment', 'post the comment in Craft'),
		toggle('moveParagraph', 'writeMoveParagraph', 'move the selected paragraph'),
		toggle('deleteParagraph', 'writeDeleteParagraph', 'delete the selected paragraph'),
		{
			displayName: 'Confirm Paragraph',
			name: 'confirmParagraph',
			type: 'string',
			default: '',
			required: true,
			noDataExpression: true,
			displayOptions: { show: { ...show('deleteParagraph'), writeDeleteParagraph: [true] } },
			description:
				'Copy the entire paragraph from the preview. Only this exact text can be deleted.',
		},
	];
}
