/** Craft Space folder resource. */
import type { INodeProperties } from 'n8n-workflow';

import { folderListDescription } from './list';
import { folderAction } from './actions';
import { folderFields } from './fields';

const show = { resource: ['folder'], connectionScope: ['space'], '@version': [2] };

/** Keep List as the default. Each write action first reads the hierarchy. */
export const folderDescription: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show },
		default: 'list',
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create a folder',
				description: 'Preview a folder at the top level or inside a chosen folder',
				routing: {
					request: { method: 'GET', url: '/folders' },
					output: { postReceive: [folderAction('create')] },
				},
			},
			{
				name: 'Delete Empty Folder',
				value: 'deleteEmpty',
				action: 'Delete an empty folder',
				description: 'Check the exact path and contents before removing one empty folder',
				routing: {
					request: { method: 'GET', url: '/folders' },
					output: { postReceive: [folderAction('deleteEmpty')] },
				},
			},
			{
				name: 'List',
				value: 'list',
				action: 'List folders',
				description: 'Retrieve the folder hierarchy and built-in locations',
				routing: { request: { method: 'GET', url: '/folders' } },
			},
			{
				name: 'Move',
				value: 'move',
				action: 'Move a folder',
				description: 'Compare the old and new paths before moving a folder with its contents',
				routing: {
					request: { method: 'GET', url: '/folders' },
					output: { postReceive: [folderAction('move')] },
				},
			},
		],
	},
	...folderListDescription,
	...folderFields,
];
