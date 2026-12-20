/**
 * BLOCK RESOURCE INDEX
 * Operations: Get, Insert, Update, Delete, Move, Search
 */
import { createBlockMove } from '../../../shared/blockPosition';
import type { INodeProperties } from 'n8n-workflow';

import { blockGetDescription } from './get';
import { blockInsertDescription, blockInsertPreSend } from './insert';
import { blockUpdateDescription } from './update';
import { blockDeleteDescription } from './delete';
import { blockMoveDescription } from './move';
import { blockSearchDescription } from './search';
import { guidedUpload, uploadPostReceive } from '../../../shared/uploadUi';

const showOnlyForBlocks = { resource: ['block'] };

export const blockDescription: INodeProperties[] = [
	// OPERATION SELECTOR
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: showOnlyForBlocks },
		options: [
			{
				name: 'Delete',
				value: 'delete',
				action: 'Delete blocks from a daily note',
				description: 'Delete blocks by their IDs',
				routing: {
					request: {
						method: 'DELETE',
						url: '/blocks',
					},
				},
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get blocks from a daily note',
				description: 'Fetch content from daily notes by date or block ID',
				routing: {
					request: {
						method: 'GET',
						url: '/blocks',
					},
				},
			},
			{
				name: 'Insert',
				value: 'insert',
				action: 'Insert blocks into a daily note',
				description: 'Insert content into a daily note',
				routing: {
					request: {
						method: 'POST',
						url: '/blocks',
					},
					send: {
						preSend: [blockInsertPreSend],
					},
				},
			},
			{
				name: 'Move',
				value: 'move',
				action: 'Move blocks',
				description: 'Move blocks to reorder or move to a different daily note',
				routing: {
					request: {
						method: 'PUT',
						url: '/blocks/move',
					},
					send: { preSend: [createBlockMove('date')] },
				},
			},
			{
				name: 'Search in Document',
				value: 'searchInDocument',
				action: 'Search in a specific daily note',
				description: 'Search content within a specific daily note using regex',
				routing: {
					request: {
						method: 'GET',
						url: '/blocks/search',
					},
				},
			},
			{
				name: 'Update',
				value: 'update',
				action: 'Update blocks in a daily note',
				description: 'Update content in daily notes',
				routing: {
					request: {
						method: 'PUT',
						url: '/blocks',
					},
				},
			},
			{
				name: 'Upload File',
				value: 'upload',
				action: 'Upload a file',
				description: 'Upload a file and insert it as a block',
				routing: {
					request: { method: 'POST', url: '/upload' },
					send: { preSend: [guidedUpload('craftDailyNotesApi')] },
					output: { postReceive: [uploadPostReceive] },
				},
			},
		],
		default: 'get',
	},

	// Spread operation-specific fields
	...blockGetDescription,
	...blockInsertDescription,
	...blockUpdateDescription,
	...blockDeleteDescription,
	...blockMoveDescription,
	...blockSearchDescription,
];
