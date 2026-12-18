import type { IDataObject, IExecuteSingleFunctions, ILoadOptionsFunctions } from 'n8n-workflow';
import { documentKey } from './documentFilter';
import { craftApiRequest } from './transport';

type Context = ILoadOptionsFunctions | IExecuteSingleFunctions;
export interface DocumentItem extends IDataObject {
	id: string;
	title: string;
	isDeleted?: boolean;
	dailyNoteDate?: string;
	clickableLink?: string;
}

/** Parse only Craft's document links. These tokens are not API document IDs. */
function linkKey(value: unknown): string | undefined {
	if (typeof value !== 'string') return;
	const link = value.trim();
	const direct =
		/^https:\/\/docs\.craft\.do\/editor\/d\/([\w-]+)\/([\w-]+)\/?$/i.exec(link) ??
		/^craftdocs:\/\/open\?spaceId=([\w-]+)&documentId=([\w-]+)$/i.exec(link);
	const reverse = /^craftdocs:\/\/open\?documentId=([\w-]+)&spaceId=([\w-]+)$/i.exec(link);
	const space = direct?.[1] ?? reverse?.[2];
	const token = direct?.[2] ?? reverse?.[1];
	return space && token ? documentKey(space) + '/' + documentKey(token) : undefined;
}

/** Reject unsupported links before reading from the credential's API URL. */
export function requireDocumentLink(value: unknown): string {
	const key = linkKey(value);
	if (!key)
		throw new Error(
			'Paste a Craft document link from the app or web editor. For a public share link or a block link, choose the document by title instead.',
		);
	return key;
}

/** Space lists can contain trashed entries without a deletion flag. */
async function getTrashIds(context: Context): Promise<Set<string>> {
	const trash = (await craftApiRequest.call(context, 'GET', '/documents', {
		location: 'trash',
	})) as { items?: DocumentItem[] };
	if (
		!Array.isArray(trash?.items) ||
		trash.items.some((item) => typeof item?.id !== 'string' || !item.id.trim())
	) {
		throw new Error('Craft returned an invalid Trash list. Refresh the document selection.');
	}
	return new Set(trash.items.map((item) => documentKey(item.id)));
}

/** Filter selectors and lookups without altering the explicit List operation. */
export async function visibleDocuments(
	context: Context,
	items: unknown,
	key?: string,
): Promise<DocumentItem[]> {
	if (!Array.isArray(items))
		throw new Error(
			'Craft returned an invalid document list. Check the connection type and API URL.',
		);
	const trash =
		items.length && context.getNodeParameter('connectionScope', 'selected') === 'space'
			? await getTrashIds(context)
			: undefined;
	const visible = items.filter(
		(doc): doc is DocumentItem =>
			typeof doc?.id === 'string' &&
			!!doc.id.trim() &&
			!doc.isDeleted &&
			!trash?.has(documentKey(doc.id)) &&
			(!key || linkKey(doc.clickableLink) === key),
	);
	if (key && visible.length > 1)
		throw new Error('More than one document matches the link. Choose a document from the list.');
	if (key && !visible.length)
		throw new Error(
			'This document is not available. Check the space, the shared documents and Trash, or choose it by title.',
		);
	return visible;
}
