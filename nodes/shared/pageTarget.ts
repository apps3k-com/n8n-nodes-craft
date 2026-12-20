import type { IDataObject, IExecuteSingleFunctions, ILoadOptionsFunctions } from 'n8n-workflow';
import { documentKey } from '../CraftDocuments/shared/documentFilter';
import { documentItems } from '../CraftDocuments/resources/document/guided';
import { craftRequest, writeAdvice } from './craftRequest';
import { incomplete } from './structure';

/** Direct block access can still succeed in Trash. Verify the parent before each lookup. */
export async function activePage(
	ctx: IExecuteSingleFunctions | ILoadOptionsFunctions,
	credential: string,
	qs: IDataObject,
) {
	if (typeof qs.id !== 'string') return qs;
	const key = documentKey(qs.id);
	/** Keep connection URLs and remote error details out of the picker. */
	const list = async (query?: IDataObject) => {
		try {
			return documentItems(
				await craftRequest(ctx, credential, '/documents', {
					method: 'GET',
					...(query ? { qs: query } : {}),
				}),
			);
		} catch (error) {
			throw new Error(
				'Could not verify the document list and Trash. Check your connection.' + writeAdvice(error),
			);
		}
	};
	const docs = await list();
	if (!docs.some((doc) => documentKey(doc.id) === key && !doc.isDeleted))
		throw new Error('Select an available document from the list. Check your connection and Trash.');
	if (ctx.getNodeParameter('connectionScope', 'selected') === 'space') {
		const bin = await list({ location: 'trash' });
		if (bin.some((doc) => documentKey(doc.id) === key))
			throw new Error('This document is in Trash. Choose an active document.');
	}
	return qs;
}

/** Verify that a single complete page was returned and each of its children is identifiable. */
export function pageContents(data: IDataObject, qs: IDataObject) {
	const id = data?.id;
	if (
		typeof id !== 'string' ||
		!id.trim() ||
		data.type !== 'page' ||
		!Array.isArray(data.content) ||
		(typeof qs.id === 'string' && documentKey(qs.id) !== documentKey(id)) ||
		incomplete(data)
	)
		throw new Error('Craft did not return the expected page. Check the document or daily note.');
	if (data.total != null && data.total !== data.content.length)
		throw new Error('Craft returned an incomplete page. Refresh the page before trying again.');
	const ids = new Set([documentKey(id)]);
	for (const entry of data.content) {
		const block = entry as IDataObject;
		if (typeof block?.id !== 'string' || !block.id.trim() || ids.has(documentKey(block.id)))
			throw new Error('The page contains missing or duplicate IDs. Refresh the page.');
		if (incomplete(block) || (block.metadata != null && incomplete(block.metadata as IDataObject)))
			throw new Error('Craft returned an incomplete page. Refresh the page before trying again.');
		ids.add(documentKey(block.id));
	}
	return { id, content: data.content as Array<IDataObject & { id: string }> };
}
