import type {
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeProperties,
	INodePropertyOptions,
} from 'n8n-workflow';
import { requireDocumentLink, visibleDocuments } from '../../shared/documentLink';

/** Validate locally. The pasted URL is never the target of an HTTP request. */
async function lookupRequest(
	this: IExecuteSingleFunctions,
	request: IHttpRequestOptions,
): Promise<IHttpRequestOptions> {
	requireDocumentLink(this.getNodeParameter('documentLink', ''));
	request.qs = { fetchMetadata: true };
	return request;
}

/** Emit just the one accessible document so downstream steps can use its API ID. */
async function lookupResult(
	this: IExecuteSingleFunctions,
	items: INodeExecutionData[],
): Promise<INodeExecutionData[]> {
	const key = requireDocumentLink(this.getNodeParameter('documentLink', ''));
	if (items.length !== 1) throw new Error('Expected one document list from Craft.');
	const [document] = await visibleDocuments(this, items[0].json.items, key);
	return [{ ...items[0], json: document }];
}

export const resolveLinkRouting: INodePropertyOptions['routing'] = {
	request: { method: 'GET', url: '/documents' },
	send: { preSend: [lookupRequest] },
	output: { postReceive: [lookupResult] },
};

export const documentLinkField: INodeProperties = {
	displayName: 'Document Link',
	name: 'documentLink',
	type: 'string',
	required: true,
	default: '',
	displayOptions: { show: { '@version': [2], resource: ['document'], operation: ['resolveLink'] } },
	placeholder: 'https://docs.craft.do/editor/d/…/…',
	description:
		'Paste a document link from the Craft app or web editor. Use the returned ID in the next step. Public share and block links are unsupported.',
};
