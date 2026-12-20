import type { INodeProperties, INodePropertyOptions } from 'n8n-workflow';
import { contentActions, contentFields, contentParent } from './contentUi';
import { paragraphRead, paragraphEdit, type ParagraphCredential } from './paragraph';

const displayOptions = {
	show: { resource: ['block'], operation: ['editParagraph'], '@version': [2] },
};

/** Add the paragraph editor only to the v2 selector, leaving all saved block routes intact. */
export function withParagraphEditor(
	fields: INodeProperties[],
	credential: ParagraphCredential,
): INodeProperties[] {
	const daily = credential === 'craftDailyNotesApi';
	const edit: INodePropertyOptions = {
		name: 'Edit Paragraph',
		value: 'editParagraph',
		action: 'Edit a plain text paragraph',
		description: 'Pick a paragraph by its text and compare it with a new line before saving',
		routing: {
			request: { method: 'GET', url: '/blocks' },
			send: { preSend: [paragraphRead(credential)] },
			output: { postReceive: [paragraphEdit(credential)] },
		},
	};
	const options = fields.find((p) => p.name === 'operation')!;
	const actions = options.options as INodePropertyOptions[];
	const parent = contentParent(credential, 'paragraph', {
		show: {
			...displayOptions.show,
			operation: ['editParagraph', 'addContent', 'addComment', 'moveParagraph', 'deleteParagraph'],
		},
	});
	return [
		...[1, 2].map(
			(version): INodeProperties => ({
				...options,
				displayOptions: { show: { resource: ['block'], '@version': [version] } },
				options:
					version === 1
						? actions
						: [...actions, edit, ...contentActions(credential)].sort((a, b) =>
								a.name.localeCompare(b.name, 'en'),
							),
			}),
		),
		...fields.filter((p) => p.name !== 'operation'),
		parent,
		{
			displayName: 'Paragraph',
			name: 'paragraph',
			type: 'resourceLocator',
			default: { mode: 'list', value: '' },
			required: true,
			displayOptions: {
				show: {
					...displayOptions.show,
					operation: ['editParagraph', 'moveParagraph', 'deleteParagraph'],
				},
			},
			description:
				'Choose a plain paragraph by its text and position. Only the first level is shown. Headings, tasks and formatted text are excluded.',
			typeOptions: {
				loadOptionsDependsOn: daily
					? ['paragraphDate']
					: ['connectionScope', 'paragraphDocument.value'],
			},
			modes: [
				{
					displayName: 'From List',
					name: 'list',
					type: 'list',
					placeholder: 'Search by words in the paragraph...',
					typeOptions: { searchListMethod: 'searchParagraphs', searchable: true },
				},
			],
		},
		{
			displayName: 'New Text',
			name: 'newText',
			type: 'string',
			default: '',
			required: true,
			displayOptions,
			placeholder: 'Meet on Saturday.',
			description:
				'The whole replacement paragraph. Enter a single line of plain text without Markdown.',
		},
		{
			displayName: 'Write Changes',
			name: 'writeParagraph',
			type: 'boolean',
			default: false,
			noDataExpression: true,
			displayOptions,
			description:
				'Whether to replace the paragraph. Leave off and run this step first to compare the original line with your new text.',
		},
		...contentFields(credential),
	];
}
