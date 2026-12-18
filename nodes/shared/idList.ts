import type { IDataObject, IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { resolveResourceId } from './resourceLocator';

type IdParameter = 'blockIds' | 'taskIds' | 'idsToDelete' | 'documentIds';

/** Keep opaque IDs while rejecting delimiters, wildcards and missing-value placeholders. */
function isId(id: string): boolean {
	return (
		id.length > 0 &&
		!/[\p{Cc}\s,*[\]{}"']/u.test(id) &&
		!/^(null|undefined|true|false|\.{1,2})$/i.test(id)
	);
}

/** Never treat malformed JSON or a partial list as a set of write targets. */
export function parseIds(value: unknown): string[] {
	let entries = value;
	if (typeof value === 'string') {
		const text = value.trim();
		entries = text.startsWith('[') ? JSON.parse(text) : text.split(',');
	}
	if (!Array.isArray(entries) || !entries.length) throw new Error('Empty ID list');
	return entries.map((entry: unknown) => {
		const id = typeof entry === 'string' ? entry.trim() : '';
		if (!isId(id)) throw new Error('Invalid ID');
		return id;
	});
}

/** Parse resolved inputs in TypeScript, outside n8n's routing expression evaluator. */
export function createIdListPreSend(parameter: IdParameter) {
	return async function (
		this: IExecuteSingleFunctions,
		request: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		const value = this.getNodeParameter(parameter, '');
		const filter = parameter === 'documentIds';
		if (filter && (value == null || (typeof value === 'string' && !value.trim()))) return request;
		if (
			parameter === 'idsToDelete' &&
			!isId(resolveResourceId(this.getNodeParameter('collectionId', '')))
		) {
			throw new NodeOperationError(this.getNode(), 'Select a collection before deleting items.');
		}

		let ids: string[];
		try {
			ids = parseIds(value);
		} catch {
			throw new NodeOperationError(
				this.getNode(),
				'Provide a valid ID, a comma-separated list of IDs, or a non-empty JSON array of ID strings.',
			);
		}
		if (filter) {
			request.qs = { ...request.qs, documentIds: ids };
		} else {
			const key = parameter === 'taskIds' ? 'idsToDelete' : parameter;
			request.body = { ...(request.body as IDataObject), [key]: ids };
		}
		return request;
	};
}
