/**
 * DOCUMENT RESOURCE INDEX
 * Operations: List, Find by Link, Create, Create Project, Move, Delete, Restore
 */
import type { INodeProperties } from 'n8n-workflow';

import { documentCreateDescription } from './create';
import { createProject, projectFields } from './project';
import { documentDeleteDescription } from './delete';
import { documentListDescription, filterListedDocuments, listDateFilters } from './list';
import { documentLinkField, resolveLinkRouting } from './link';
import { documentMoveDescription } from './move';
import { restoreDocument, trashDocumentField } from './restore';
import { writeDocumentChanges } from './guided';
import { documentCreatePreSend, documentDeletePreSend, documentMovePreSend } from './organization';

const showOnlyForDocument = { resource: ['document'] };

export const documentDescription: INodeProperties[] = [
	// Version 1 selector is retained so saved selected-document workflows remain unchanged.
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { ...showOnlyForDocument, '@version': [1] } },
		options: [
			{
				name: 'List',
				value: 'list',
				action: 'List all documents',
				description: 'Retrieve all documents accessible through this connection',
				routing: {
					request: {
						method: 'GET',
						url: '/documents',
					},
				},
			},
		],
		default: 'list',
	},
	// n8n generates AI types from the first v2 selector. Keep the full set first and both scope guards.
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: { ...showOnlyForDocument, connectionScope: ['space'], '@version': [2] },
		},
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create a document',
				description: 'Create a document in Unsorted, Templates, or a folder',
				routing: {
					request: { method: 'POST', url: '/documents' },
					send: { preSend: [documentCreatePreSend] },
				},
			},
			{
				name: 'Create Project',
				value: 'createProject',
				action: 'Create a project with an introduction and tasks',
				description:
					'Plan a document and dated tasks, check the preview and optionally create them together',
				routing: {
					request: { method: 'GET', url: '/documents' },
					output: { postReceive: [createProject] },
				},
			},
			{
				name: 'Delete',
				value: 'delete',
				action: 'Move a document to trash',
				description: 'Soft-delete a document by moving it to Trash',
				routing: {
					request: { method: 'DELETE', url: '/documents' },
					send: { preSend: [documentDeletePreSend] },
				},
			},
			{
				name: 'Find by Link',
				value: 'resolveLink',
				action: 'Find a document by link',
				description: 'Look up the document ID and title from a Craft app or web editor link',
				routing: resolveLinkRouting,
			},
			{
				name: 'List',
				value: 'list',
				action: 'List documents',
				description: 'List documents in the connected Space',
				routing: {
					request: { method: 'GET', url: '/documents' },
					send: { preSend: [listDateFilters] },
					output: { postReceive: [filterListedDocuments] },
				},
			},
			{
				name: 'Move',
				value: 'move',
				action: 'Move a document',
				description: 'Move a document to Unsorted, Templates, or a folder',
				routing: {
					request: { method: 'PUT', url: '/documents/move' },
					send: { preSend: [documentMovePreSend] },
				},
			},
			{
				name: 'Restore From Trash',
				value: 'restore',
				action: 'Restore a document from trash',
				description: 'Choose a deleted document and preview where to restore it',
				routing: {
					request: {
						method: 'GET',
						url: '/documents',
						qs: { location: 'trash', fetchMetadata: true },
					},
					output: { postReceive: [restoreDocument] },
				},
			},
		],
		default: 'list',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: { ...showOnlyForDocument, connectionScope: ['selected'], '@version': [2] },
		},
		options: [
			{
				name: 'List',
				value: 'list',
				action: 'List all documents',
				description: 'Retrieve documents accessible through this connection',
				routing: { request: { method: 'GET', url: '/documents' } },
			},
			{
				name: 'Find by Link',
				value: 'resolveLink',
				action: 'Find a document by link',
				description: 'Look up the document ID and title from a Craft app or web editor link',
				routing: resolveLinkRouting,
			},
		],
		default: 'list',
	},

	// Spread operation-specific fields
	...documentListDescription,
	documentLinkField,
	...documentCreateDescription,
	...projectFields,
	trashDocumentField,
	...documentMoveDescription,
	...documentDeleteDescription,
	writeDocumentChanges('createProject', 'writeProject'),
	writeDocumentChanges('restore', 'writeRestore'),
];
