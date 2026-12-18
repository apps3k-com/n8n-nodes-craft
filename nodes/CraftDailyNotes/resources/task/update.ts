/**
 * TASK UPDATE OPERATION
 * PUT /tasks - Update existing tasks
 */
import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeProperties,
} from 'n8n-workflow';

const showOnlyForTaskUpdate = { operation: ['update'], resource: ['task'] };

interface TaskChange {
	id: string;
	markdown?: string;
	state?: string;
	scheduleDate?: string;
	deadlineDate?: string;
}

/** Preserve saved 'cancelled' choices while sending the canonical Craft task state. */
async function updateTasks(
	this: IExecuteSingleFunctions,
	request: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const { taskValues = [] } = this.getNodeParameter('tasksToUpdate', {}) as {
		taskValues?: TaskChange[];
	};
	const tasksToUpdate = taskValues.map(({ id, markdown, state, scheduleDate, deadlineDate }) => {
		const task: IDataObject = { id };
		if (markdown) task.markdown = markdown;
		const taskInfo: IDataObject = {};
		if (state) taskInfo.state = state === 'cancelled' ? 'canceled' : state;
		if (scheduleDate) taskInfo.scheduleDate = scheduleDate;
		if (deadlineDate) taskInfo.deadlineDate = deadlineDate;
		if (Object.keys(taskInfo).length) task.taskInfo = taskInfo;
		return task;
	});
	request.body = { tasksToUpdate };
	return request;
}

export const taskUpdateDescription: INodeProperties[] = [
	// Tasks to Update
	{
		displayName: 'Tasks to Update',
		name: 'tasksToUpdate',
		type: 'fixedCollection',
		typeOptions: {
			multipleValues: true,
		},
		default: {},
		placeholder: 'Add Task',
		displayOptions: { show: showOnlyForTaskUpdate },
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
						description: 'New deadline date (optional)',
					},
					{
						displayName: 'New Content',
						name: 'markdown',
						type: 'string',
						default: '',
						placeholder: 'Updated task content',
						description: 'The new task content (optional)',
					},
					{
						displayName: 'Schedule Date',
						name: 'scheduleDate',
						type: 'string',
						default: '',
						placeholder: 'today, tomorrow, or YYYY-MM-DD',
						description: 'New schedule date (optional)',
					},
					{
						displayName: 'State',
						name: 'state',
						type: 'options',
						options: [
							{
								name: "Don't Change",
								value: '',
								description: 'Keep the current task state',
							},
							{
								name: 'To Do',
								value: 'todo',
							},
							{
								name: 'Done',
								value: 'done',
							},
							{
								name: 'Canceled',
								value: 'canceled',
							},
						],
						default: '',
						description:
							'The task state (leave empty to keep current state, marking as done/canceled moves to logbook)',
					},
					{
						displayName: 'Task ID',
						name: 'id',
						type: 'string',
						default: '',
						required: true,
						placeholder: 'Task ID',
						description: 'The ID of the task to update',
					},
				],
			},
		],
		routing: { send: { preSend: [updateTasks] } },
	},
];
