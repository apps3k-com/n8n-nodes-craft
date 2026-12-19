import type {
	IDataObject,
	IExecuteSingleFunctions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodeListSearchResult,
	INodeProperties,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { craftRequest, writeAdvice } from '../../../shared/craftRequest';
import { documentKey } from '../../shared/documentFilter';
import { documentItems, documentPlan, type ListedDocument } from './guided';
import { resolveLocatorId } from './organization';

export const trashDocumentField: INodeProperties = {
	displayName: 'Document in Trash',
	name: 'trashDocumentId',
	type: 'resourceLocator',
	default: { mode: 'list', value: '' },
	required: true,
	description:
		'Find a deleted document by title. Check its last change date and ID when names match.',
	displayOptions: {
		show: {
			resource: ['document'],
			operation: ['restore'],
			connectionScope: ['space'],
			'@version': [2],
		},
	},
	modes: [
		{
			displayName: 'From List',
			name: 'list',
			type: 'list',
			placeholder: 'Search Trash...',
			typeOptions: { searchListMethod: 'searchTrashDocuments', searchable: true },
		},
		{ displayName: 'ID', name: 'id', type: 'string', placeholder: 'Enter a deleted document ID' },
	],
};

/** Keep daily notes out of the restore picker because Craft cannot move them. */
function restorable(trash: IDataObject) {
	return documentItems(trash).filter((doc) => !doc.dailyNoteDate);
}

/** Label untitled documents without confusing the label with a real title. */
function title(doc: ListedDocument): string {
	return typeof doc.title === 'string' && doc.title.trim() ? doc.title : 'Untitled';
}

/** Search the current Space Trash by title or ID and page the results locally. */
export async function searchTrashDocuments(
	this: ILoadOptionsFunctions,
	filter = '',
	paginationToken?: string,
): Promise<INodeListSearchResult> {
	const offset = Number(paginationToken ?? 0);
	if (!Number.isSafeInteger(offset) || offset < 0)
		throw new Error('Invalid Trash page. Search again.');
	const data = await craftRequest(this, 'craftDocumentsApi', '/documents', {
		method: 'GET',
		qs: { location: 'trash', fetchMetadata: true },
	});
	const query = filter.trim().toLowerCase();
	const found = restorable(data).filter((doc) =>
		(title(doc) + ' ' + doc.id).toLowerCase().includes(query),
	);
	return {
		results: found.slice(offset, offset + 100).map((doc) => ({
			name: title(doc),
			value: doc.id,
			description: [typeof doc.lastModifiedAt === 'string' ? doc.lastModifiedAt : '', doc.id]
				.filter(Boolean)
				.join(' · '),
		})),
		...(offset + 100 < found.length ? { paginationToken: String(offset + 100) } : {}),
	};
}

/** Move only the selected Trash entry, then check its ID in both source and destination. */
export async function restoreDocument(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	const id = resolveLocatorId(this.getNodeParameter('trashDocumentId', ''));
	if (!id) throw new NodeOperationError(this.getNode(), 'Choose a document in Trash first.');
	if (items.length !== 1)
		throw new NodeOperationError(this.getNode(), 'Expected one Trash list from Craft.');
	/** Compare only the chosen identifier, even when titles are identical. */
	const sameId = (doc: ListedDocument) => documentKey(doc.id) === documentKey(id);
	const doc = restorable(items[0].json).find(sameId);
	if (!doc)
		throw new NodeOperationError(
			this.getNode(),
			'This document is no longer available in Trash or is a daily note. Refresh Document in Trash and choose again.',
		);
	const { write, target, destination } = await documentPlan(this, 'writeRestore');
	if (write) {
		try {
			const moved = await craftRequest(this, 'craftDocumentsApi', '/documents/move', {
				method: 'PUT',
				body: { documentIds: [doc.id], destination: target },
			});
			const receipt = documentItems(moved);
			if (receipt.length !== 1 || !sameId(receipt[0])) throw new Error('Unexpected restore result');
			// A folder listing includes its descendants. Check the exact destination as well.
			const confirmed = receipt[0].destination as IDataObject;
			if (confirmed?.destination !== target.destination || confirmed?.folderId !== target.folderId)
				throw new Error('Unexpected restore destination');
			const trash = await craftRequest(this, 'craftDocumentsApi', '/documents', {
				method: 'GET',
				qs: { location: 'trash' },
			});
			const result = await craftRequest(this, 'craftDocumentsApi', '/documents', {
				method: 'GET',
				qs: target.folderId ? { folderId: target.folderId } : { location: target.destination },
			});
			if (documentItems(trash).some(sameId) || !documentItems(result).some(sameId))
				throw new Error('Unexpected document location');
		} catch (error) {
			throw new NodeOperationError(
				this.getNode(),
				'Could not confirm the restore. Check Trash and the destination in Craft before trying again.' +
					writeAdvice(error),
			);
		}
	}
	return [
		{
			...items[0],
			json: {
				action: 'restore',
				id: doc.id,
				title: title(doc),
				destination,
				preview: !write,
				written: write,
			},
		},
	];
}
