import type { INodeProperties } from 'n8n-workflow';

const show = { resource: ['folder'], connectionScope: ['space'], '@version': [2] };

/** Use different pickers so moving a folder cannot offer a destination inside itself. */
function pick(
	displayName: string,
	name: string,
	operation: string[],
	searchListMethod: string,
	description: string,
): INodeProperties {
	const parent = name === 'parentFolder';
	return {
		displayName,
		name,
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: true,
		description,
		displayOptions: {
			show: { ...show, operation, ...(parent ? { folderLevel: ['inside'] } : {}) },
		},
		typeOptions: { loadOptionsDependsOn: parent ? ['operation', 'sourceFolder'] : ['operation'] },
		modes: [
			{
				displayName: 'From List',
				name: 'list',
				type: 'list',
				placeholder: 'Search by folder name or path...',
				typeOptions: { searchListMethod, searchable: true },
			},
			{ displayName: 'By ID', name: 'id', type: 'string', placeholder: 'Enter a folder ID' },
		],
	};
}

/** Switching actions must never carry an earlier write selection across to another action. */
function writeSwitch(name: string, operation: string, description: string): INodeProperties {
	return {
		displayName: 'Write Changes',
		name,
		type: 'boolean',
		default: false,
		noDataExpression: true,
		description,
		displayOptions: { show: { ...show, operation: [operation] } },
	};
}

export const folderFields: INodeProperties[] = [
	{
		displayName: 'Folder Name',
		name: 'folderName',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'e.g. Seedlings',
		description: 'Choose a new name. Another folder at the same level cannot have that name.',
		displayOptions: { show: { ...show, operation: ['create'] } },
	},
	pick(
		'Folder to Move',
		'sourceFolder',
		['move'],
		'searchFolders',
		'Choose the folder to move. Its documents and subfolders will move with it.',
	),
	pick(
		'Empty Folder',
		'sourceFolder',
		['deleteEmpty'],
		'searchEmptyFolders',
		'Only folders without documents or subfolders appear here. Check the full path in the preview.',
	),
	{
		displayName: 'Destination',
		name: 'folderLevel',
		type: 'options',
		noDataExpression: true,
		default: 'root',
		displayOptions: { show: { ...show, operation: ['create', 'move'] } },
		options: [
			{
				name: 'Top Level',
				value: 'root',
				description: 'Place the folder at the top level of the Space',
			},
			{ name: 'Inside a Folder', value: 'inside', description: 'Choose the parent folder by name' },
		],
	},
	pick(
		'Parent Folder',
		'parentFolder',
		['create', 'move'],
		'searchFolderParents',
		'Choose the folder that should contain this one',
	),
	writeSwitch(
		'writeFolderCreate',
		'create',
		'Whether to create the folder. Leave off and run the step first to check the new path.',
	),
	writeSwitch(
		'writeFolderMove',
		'move',
		'Whether to move the folder and everything in it. Leave off to compare both paths first.',
	),
	writeSwitch(
		'writeFolderDelete',
		'deleteEmpty',
		'Whether to delete this empty folder. Leave off to preview the path. Do not edit the folder during the run.',
	),
	{
		displayName: 'Confirm Folder Path',
		name: 'confirmFolderPath',
		type: 'string',
		default: '',
		required: true,
		noDataExpression: true,
		placeholder: 'e.g. Garden / Seedlings',
		description:
			'Type the exact path shown in the preview. Only delete an empty folder when nobody else is using it.',
		displayOptions: { show: { ...show, operation: ['deleteEmpty'], writeFolderDelete: [true] } },
	},
];
