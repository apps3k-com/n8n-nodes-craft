import type {
	IDataObject,
	IExecuteSingleFunctions,
	INodeExecutionData,
	INodeProperties,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

import { craftRequest, writeAdvice } from '../../../shared/craftRequest';
import { craftDate, dateOrderReversed } from '../../../shared/craftDate';
import { documentKey } from '../../shared/documentFilter';
import { documentItems, documentPlan } from './guided';

const displayOptions = {
	show: {
		resource: ['document'],
		operation: ['createProject'],
		connectionScope: ['space'],
		'@version': [2],
	},
};
const MAX_TASKS = 20;
export const projectFields: INodeProperties[] = [
	{
		displayName: 'Introduction',
		name: 'introduction',
		type: 'string',
		typeOptions: { rows: 4 },
		default: '',
		description: 'Start the document with text or Markdown. Add tasks below to give them dates.',
		placeholder: 'What would you like to achieve?',
		displayOptions,
	},
	{
		displayName: 'Tasks',
		name: 'projectTasks',
		type: 'fixedCollection',
		typeOptions: { multipleValues: true },
		placeholder: 'Add Task',
		description: 'Give each task a name. Add up to 20 tasks. Leave dates blank to plan them later.',
		default: {},
		displayOptions,
		options: [
			{
				displayName: 'Task',
				name: 'task',
				values: [
					{
						displayName: 'Task',
						name: 'text',
						type: 'string',
						default: '',
						required: true,
						placeholder: 'Order seeds',
					},
					{
						displayName: 'Schedule Date',
						name: 'scheduleDate',
						type: 'string',
						default: '',
						placeholder: 'tomorrow',
						description: 'When you plan to start. Enter YYYY-MM-DD, today, tomorrow or yesterday.',
					},
					{
						displayName: 'Deadline Date',
						name: 'deadlineDate',
						type: 'string',
						default: '',
						placeholder: '2027-05-01',
						description: 'When the task is due. Enter YYYY-MM-DD, today, tomorrow or yesterday.',
					},
				],
			},
		],
	},
];

interface ProjectTask extends IDataObject {
	text: string;
	scheduleDate?: string;
	deadlineDate?: string;
}

/** Validate the entire form before creating a document or attaching any tasks. */
function readProject(ctx: IExecuteSingleFunctions) {
	const title = ctx.getNodeParameter('title', '');
	if (typeof title !== 'string' || !title.trim() || /[\r\n]/.test(title.trim()))
		throw new Error('Enter a project title on one line.');
	const introduction = ctx.getNodeParameter('introduction', '');
	if (typeof introduction !== 'string') throw new Error('Enter text or Markdown in Introduction.');
	const group = ctx.getNodeParameter('projectTasks', {}) as { task?: IDataObject[] };
	const entries = group?.task ?? [];
	if (!Array.isArray(entries) || entries.length > MAX_TASKS)
		throw new Error('Add up to 20 tasks to one project.');
	if (!introduction.trim() && !entries.length)
		throw new Error('Enter an introduction or add at least one task.');
	const tasks = entries.map((row, index): ProjectTask => {
		const name = 'Task ' + (index + 1);
		if (typeof row?.text !== 'string' || !row.text.trim() || /[\r\n]/.test(row.text.trim()))
			throw new Error(name + ' needs a name on one line.');
		const task: ProjectTask = { text: row.text.trim() };
		for (const key of ['scheduleDate', 'deadlineDate'] as const) {
			const date = row[key];
			if (date == null || (typeof date === 'string' && !date.trim())) continue;
			task[key] = craftDate(
				date,
				name + (key === 'scheduleDate' ? ' Schedule Date' : ' Deadline Date'),
			);
		}
		if (
			task.scheduleDate &&
			task.deadlineDate &&
			dateOrderReversed(task.scheduleDate, task.deadlineDate)
		)
			throw new Error(name + ' has a deadline before its schedule date. Check both dates.');
		return task;
	});
	return { title: title.trim(), introduction: introduction.trim(), tasks };
}

/** Compare active titles without treating case or accidental outer spaces as a new project. */
function normalizedTitle(title: string): string {
	return title.trim().normalize('NFC').toLowerCase();
}

/** Use the exact ID returned by Create. Never look up a new write target by title. */
export async function createProject(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	const { title, introduction, tasks } = readProject(this);
	const { target, destination, write } = await documentPlan(this, 'writeProject');
	if (target.destination === 'templates')
		throw new Error('Choose Unsorted or a folder for a project.');
	if (items.length !== 1) throw new Error('Expected one document list from Craft.');
	const existing = documentItems(items[0].json);
	const trash = existing.length
		? documentItems(
				await craftRequest(this, 'craftDocumentsApi', '/documents', {
					method: 'GET',
					qs: { location: 'trash' },
				}),
			)
		: [];
	const deleted = new Set(trash.map((d) => documentKey(d.id)));
	if (
		existing.some(
			(doc) =>
				!doc.isDeleted &&
				!deleted.has(documentKey(doc.id)) &&
				typeof doc.title === 'string' &&
				normalizedTitle(doc.title) === normalizedTitle(title),
		)
	) {
		throw new NodeOperationError(
			this.getNode(),
			'A document with this title already exists in the Space. Open it in Craft or choose a different title. Nothing was created.',
		);
	}
	const project: IDataObject = {
		action: 'createProject',
		preview: !write,
		written: false,
		title,
		destination,
		introduction,
		tasks,
		taskCount: tasks.length,
	};
	if (!write) return [{ ...items[0], json: project }];
	/** Check all reported IDs before moving to the next project step. */
	const post = async (path: string, body: IDataObject) =>
		documentItems(await craftRequest(this, 'craftDocumentsApi', path, { method: 'POST', body }));
	let step = 'the document';
	let documentId = '';
	try {
		const result = await post('/documents', { documents: [{ title }], destination: target });
		const doc = result[0];
		if (
			result.length !== 1 ||
			doc.title !== title ||
			existing.some((d) => documentKey(d.id) === documentKey(doc.id)) ||
			deleted.has(documentKey(doc.id))
		)
			throw new Error('Unexpected document');
		documentId = doc.id;
		const blockIds: string[] = [];
		const taskIds: string[] = [];
		if (tasks.length) {
			step = 'all tasks';
			const rows = await post('/tasks', {
				tasks: tasks.map(({ text, ...dates }) => ({
					markdown: text,
					location: { type: 'document', documentId: doc.id },
					...(Object.keys(dates).length ? { taskInfo: dates } : {}),
				})),
			});
			if (rows.length !== tasks.length) throw new Error('Unexpected task count');
			for (const { location } of rows) {
				if (location === undefined) continue;
				const info = location as IDataObject;
				if (
					info?.type !== 'document' ||
					typeof info.documentId !== 'string' ||
					documentKey(info.documentId) !== documentKey(doc.id)
				)
					throw new Error('Task assigned to another location');
			}
			taskIds.push(...rows.map((row) => row.id));
		}
		// Craft inserts tasks at the top. Add the introduction last so it appears first.
		if (introduction) {
			step = 'the introduction';
			const inserted = await post('/blocks', {
				markdown: introduction,
				position: { position: 'start', pageId: doc.id },
			});
			if (!inserted.length) throw new Error('Missing introduction');
			blockIds.push(...inserted.map((row) => row.id));
		}
		return [
			{
				...items[0],
				json: {
					...project,
					written: true,
					id: doc.id,
					...(doc.clickableLink ? { clickableLink: doc.clickableLink } : {}),
					blockIds,
					taskIds,
				},
			},
		];
	} catch (error) {
		const recovery = documentId
			? ' Check the document in Craft (ID ' + documentId + ') and complete any missing content.'
			: ' Check Craft for your project title before trying again.';
		throw new NodeOperationError(
			this.getNode(),
			'Could not confirm ' + step + '.' + recovery + writeAdvice(error),
		);
	}
}
