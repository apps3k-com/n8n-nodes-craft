import type {
	ILoadOptionsFunctions,
	INodePropertyOptions,
	INodeListSearchResult,
} from 'n8n-workflow';
import { craftApiRequest } from '../shared/transport';
import { requireDocumentLink, visibleDocuments } from '../shared/documentLink';

/** Only pasted links need metadata. Title searches retain the original request. */
async function choices(
	context: ILoadOptionsFunctions,
	filter = '',
): Promise<INodePropertyOptions[]> {
	const key = /^[a-z][a-z0-9+.-]*:\/\//i.test(filter.trim())
		? requireDocumentLink(filter)
		: undefined;
	const response = (await craftApiRequest.call(
		context,
		'GET',
		'/documents',
		key ? { fetchMetadata: true } : {},
	)) as { items?: unknown };
	const docs = await visibleDocuments(context, response?.items, key);
	const query = filter.toLocaleLowerCase();
	const options = docs.map((doc) => ({
		name: doc.title || `Untitled (${doc.id})`,
		value: doc.id,
		description: doc.dailyNoteDate || `ID: ${doc.id}`,
	}));
	return key || !query
		? options
		: options.filter((item) => `${item.name} ${item.value}`.toLocaleLowerCase().includes(query));
}

/** Preserve unfiltered v1 document choices. */
export async function getDocuments(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	return choices(this);
}

/** Search titles/IDs and page the editor list locally; Craft has no documented list cursor. */
export async function searchDocuments(
	this: ILoadOptionsFunctions,
	filter = '',
	paginationToken?: string,
): Promise<INodeListSearchResult> {
	const offset = paginationToken === undefined ? 0 : Number(paginationToken);
	if (!Number.isSafeInteger(offset) || offset < 0)
		throw new Error('Invalid document selection page. Search again.');
	const options = await choices(this, filter);
	return {
		results: options.slice(offset, offset + 100).map((item) => ({
			name: item.name,
			value: String(item.value),
			description: item.description,
		})),
		...(offset + 100 < options.length ? { paginationToken: String(offset + 100) } : {}),
	};
}
