/**
 * TASK ADD OPERATION
 * POST /tasks - Create new tasks
 */
import type {
	INodeProperties,
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
} from 'n8n-workflow';
import { taskScheduleFields } from '../../../shared/taskScheduleUi';
import { taskTiming } from '../../../shared/taskSchedule';

/** Build each task separately so dates, schedules and locations cannot leak across rows. */
async function addTasks(
	this: IExecuteSingleFunctions,
	request: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const { taskValues = [] } = this.getNodeParameter('tasksToAdd', {}) as {
		taskValues?: IDataObject[];
	};
	const tasks = taskValues.map((row) => {
		const task: IDataObject = {
			markdown: row.markdown,
			...taskTiming(row, false, this.getNode().typeVersion),
		};
		if (row.locationType === 'inbox') task.location = { type: 'inbox' };
		else if (row.locationType === 'dailyNote')
			task.location = { type: 'dailyNote', date: row.locationDate || 'today' };
		return task;
	});
	request.body = { tasks };
	return request;
}

const showOnlyForTaskAdd = { operation: ['add'], resource: ['task'] };

export const taskAddDescription: INodeProperties[] = [
	// Tasks to Add
	{
		displayName: 'Tasks to Add',
		name: 'tasksToAdd',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		default: {},
		placeholder: 'Add Task',
		displayOptions: { show: showOnlyForTaskAdd },
		options: [
			{
				name: 'taskValues',
				displayName: 'Task',
				values: [
					{
						displayName: 'Deadline Date',
						name: 'deadlineDate',
						type: 'string',
						default: '',
						placeholder: 'tomorrow, or YYYY-MM-DD',
						description: 'Task deadline date (optional)',
					},
					{
						displayName: 'Location Date',
						name: 'locationDate',
						type: 'string',
						default: 'today',
						placeholder: 'today, tomorrow, or YYYY-MM-DD',
						description:
							'Which daily note to add the task to (only used when Location Type is Daily Note)',
					},
					{
						displayName: 'Location Type',
						name: 'locationType',
						type: 'options',
						options: [
							{
								name: 'Daily Note',
								value: 'dailyNote',
								description: 'Add task to a specific daily note',
							},
							{
								name: 'Inbox',
								value: 'inbox',
								description: 'Add task to inbox',
							},
						],
						default: 'inbox',
						description: 'Where to add the task',
					},
					{
						displayName: 'Schedule Date',
						name: 'scheduleDate',
						type: 'string',
						default: '',
						placeholder: 'today, tomorrow, or YYYY-MM-DD',
						description: 'When the task should be scheduled (optional)',
					},
					{
						displayName: 'Task Content',
						name: 'markdown',
						type: 'string',
						default: '',
						required: true,
						placeholder: 'Buy groceries',
						description: 'The task content in markdown format',
					},
					...taskScheduleFields(false),
				],
			},
		],
		routing: { send: { preSend: [addTasks] } },
	},
];
