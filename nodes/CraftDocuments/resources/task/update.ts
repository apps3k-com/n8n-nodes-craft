import type { INodeProperties } from 'n8n-workflow';
import { taskScheduleFields } from '../../../shared/taskScheduleUi';
import { taskUpdatePreSend, spaceTaskScopes } from './organization';

const show = {
	resource: ['task'],
	connectionScope: ['space'],
	'@version': [2],
	operation: ['update'],
};

export const taskUpdateDescription: INodeProperties[] = [
	{
		displayName: 'Task Scope',
		name: 'taskScope',
		type: 'options',
		noDataExpression: true,
		default: 'active',
		displayOptions: { show },
		options: spaceTaskScopes,
	},
	{
		displayName: 'Task Document',
		name: 'documentId',
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: true,
		displayOptions: { show: { ...show, taskScope: ['document'] } },
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				typeOptions: { searchListMethod: 'searchDocuments', searchable: true },
			},
			{ displayName: 'By ID', name: 'id', type: 'string' },
		],
	},
	{
		displayName: 'Task',
		name: 'taskId',
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: true,
		displayOptions: { show },
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				typeOptions: { searchListMethod: 'searchTasks', searchable: true },
			},
			{ displayName: 'By ID', name: 'id', type: 'string' },
		],
	},
	{
		displayName: 'New Content',
		name: 'markdown',
		type: 'string',
		default: '',
		displayOptions: { show },
	},
	{
		displayName: 'State',
		name: 'state',
		type: 'options',
		noDataExpression: true,
		default: '',
		displayOptions: { show },
		options: [
			{ name: "Don't Change", value: '' },
			{ name: 'To Do', value: 'todo' },
			{ name: 'Done', value: 'done' },
			{ name: 'Canceled', value: 'canceled' },
		],
	},
	{
		displayName: 'Schedule Date',
		name: 'scheduleDate',
		type: 'string',
		placeholder: 'today, tomorrow or YYYY-MM-DD',
		description: 'Leave empty to keep the current date. To remove it, use Clear Dates.',
		default: '',
		displayOptions: { show },
	},
	{
		displayName: 'Deadline Date',
		name: 'deadlineDate',
		type: 'string',
		placeholder: 'today, tomorrow or YYYY-MM-DD',
		description: 'Leave empty to keep the current date. To remove it, use Clear Dates.',
		default: '',
		displayOptions: { show },
	},
	{
		displayName: 'Change Location',
		name: 'changeLocation',
		type: 'boolean',
		default: false,
		displayOptions: { show },
	},
	{
		displayName: 'Location',
		name: 'locationType',
		type: 'options',
		noDataExpression: true,
		default: 'inbox',
		displayOptions: { show: { ...show, changeLocation: [true] } },
		options: [
			{ name: 'Inbox', value: 'inbox' },
			{ name: 'Daily Note', value: 'dailyNote' },
			{ name: 'Document', value: 'document' },
		],
	},
	{
		displayName: 'Date',
		name: 'locationDate',
		type: 'string',
		default: 'today',
		displayOptions: { show: { ...show, changeLocation: [true], locationType: ['dailyNote'] } },
	},
	{
		displayName: 'Document',
		name: 'locationDocumentId',
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: true,
		displayOptions: { show: { ...show, changeLocation: [true], locationType: ['document'] } },
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				typeOptions: { searchListMethod: 'searchDocuments', searchable: true },
			},
			{ displayName: 'By ID', name: 'id', type: 'string' },
		],
	},
	...taskScheduleFields(true, show),
];

export const taskUpdateRouting = {
	request: { method: 'PUT' as const, url: '/tasks' },
	send: { preSend: [taskUpdatePreSend] },
};
