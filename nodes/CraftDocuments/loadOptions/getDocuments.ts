import type {
	ILoadOptionsFunctions,
	INodePropertyOptions,
	INodeListSearchResult,
} from 'n8n-workflow';
import { craftApiRequest } from '../shared/transport';
import { documentKey } from '../shared/documentFilter';

interface DocumentItem {
	id: string;
	title: string;
	isDeleted?: boolean;
	dailyNoteDate?: string;
}

/** In Space, /documents also returns trashed IDs without a deletion flag. */
async function getTrashIds(context: ILoadOptionsFunctions): Promise<Set<string>> {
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

/** Remove deleted choices only in selectors. Preserve the explicit Document List response. */
export async function getDocuments(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
	const response = (await craftApiRequest.call(this, 'GET', '/documents')) as {
		items?: DocumentItem[];
	};
	if (!Array.isArray(response?.items))
		throw new Error(
			'Craft returned an invalid document list. Check the connection type and API URL.',
		);
	const trash =
		response.items.length && this.getNodeParameter('connectionScope', 'selected') === 'space'
			? await getTrashIds(this)
			: undefined;
	return response.items
		.filter(
			(doc) =>
				typeof doc?.id === 'string' &&
				doc.id.trim() &&
				!doc.isDeleted &&
				!trash?.has(documentKey(doc.id)),
		)
		.map((doc) => ({
			name: doc.title || `Untitled (${doc.id})`,
			value: doc.id,
			description: doc.dailyNoteDate || `ID: ${doc.id}`,
		}));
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
	const query = filter.toLocaleLowerCase();
	const options = (await getDocuments.call(this)).filter((item) =>
		`${item.name} ${item.value}`.toLocaleLowerCase().includes(query),
	);
	return {
		results: options.slice(offset, offset + 100).map((item) => ({
			name: item.name,
			value: String(item.value),
			description: item.description,
		})),
		...(offset + 100 < options.length ? { paginationToken: String(offset + 100) } : {}),
	};
}
