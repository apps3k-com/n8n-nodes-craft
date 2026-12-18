import type {
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeProperties,
} from 'n8n-workflow';
import { parseIds } from '../../shared/idList';

/** Craft can vary the case of UUIDs. Other identifiers are opaque. */
export function documentKey(value: string): string {
	const id = value.trim();
	return /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id) ? id.toLowerCase() : id;
}

/** Only Selected Documents supports documentFilterMode on the server. */
async function prepareDocumentFilter(
	this: IExecuteSingleFunctions,
	request: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	const mode = this.getNodeParameter('documentFilterMode', 'include');
	if (mode !== 'include' && mode !== 'exclude')
		throw new Error('Choose Include or Exclude to filter documents.');
	if (mode === 'exclude' && !request.qs?.documentIds)
		throw new Error('Choose at least one document ID to exclude.');
	if (this.getNodeParameter('connectionScope', 'selected') === 'space') {
		if (request.qs) {
			delete request.qs.documentFilterMode;
			if (mode === 'exclude') delete request.qs.documentIds;
		}
	}
	return request;
}

/** In Space, filter Craft's returned matches before any downstream node sees them. */
async function excludeSpaceDocuments(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	if (
		this.getNodeParameter('connectionScope', 'selected') !== 'space' ||
		this.getNodeParameter('documentFilterMode', 'include') !== 'exclude'
	)
		return items;
	const excluded = new Set(parseIds(this.getNodeParameter('documentIds', '')).map(documentKey));
	return items.map((item) => {
		const rows = item.json.items;
		if (!Array.isArray(rows))
			throw new Error('Craft returned unexpected results. Cannot safely filter documents.');
		const kept = rows.filter((row) => {
			if (typeof row?.documentId !== 'string' || !row.documentId.trim())
				throw new Error(
					'Craft returned a result without a document ID. Cannot apply Exclude safely.',
				);
			return !excluded.has(documentKey(row.documentId));
		});
		return { ...item, json: { ...item.json, items: kept } };
	});
}

/** The list of IDs is resolved by the preceding field, including expressions. */
export function documentFilterMode(
	show: NonNullable<INodeProperties['displayOptions']>['show'],
): INodeProperties {
	return {
		displayName: 'Filter Mode',
		name: 'documentFilterMode',
		type: 'options',
		default: 'include',
		options: [
			{
				name: 'Include',
				value: 'include',
				description: 'Only return results from the specified documents',
			},
			{
				name: 'Exclude',
				value: 'exclude',
				description: 'Remove results from the specified documents',
			},
		],
		description:
			'With All Documents (Space), Exclude filters the results returned by Craft locally. The search result limit applies before this filter.',
		displayOptions: { show: { ...show, filterByDocuments: [true] } },
		routing: {
			send: { type: 'query', property: 'documentFilterMode', preSend: [prepareDocumentFilter] },
			output: { postReceive: [excludeSpaceDocuments] },
		},
	};
}
