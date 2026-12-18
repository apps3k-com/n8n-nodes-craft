/* eslint-disable @n8n/community-nodes/no-restricted-imports -- tests only */
import { describe, expect, it, vi } from 'vitest';
import type {
	ILoadOptionsFunctions,
	INodePropertyOptions,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
} from 'n8n-workflow';
import { documentDescription } from './index';
import { searchDocuments } from '../../loadOptions/getDocuments';

const app = 'craftdocs://open?spaceId=spot&documentId=link-token';
const web = 'https://docs.craft.do/editor/d/spot/link-token';
const page = { id: 'api-id', title: 'Notebook', clickableLink: app };
const decoy = { id: 'link-token', title: 'Notebook', clickableLink: app + '-other' };

function context(scope = 'space', link = web, items: unknown = [page, decoy], trash: unknown = []) {
	const request = vi.fn(async (_auth: string, opts: { qs?: { location?: string } }) => ({
		items: opts.qs?.location === 'trash' ? trash : items,
	}));
	const ctx = {
		getNodeParameter: (key: string, fallback: unknown) => {
			if (key === 'connectionScope') return scope;
			if (key === 'documentLink') return link;
			return fallback;
		},
		getCredentials: async () => ({ apiUrl: 'https://example.invalid/api/' }),
		helpers: { httpRequestWithAuthentication: request },
	} as unknown as ILoadOptionsFunctions & IExecuteSingleFunctions;
	return { ctx, request };
}

function route(scope = 'space') {
	const property = documentDescription.find(
		(p) => p.name === 'operation' && p.displayOptions?.show?.connectionScope?.includes(scope),
	);
	const action = (property?.options as INodePropertyOptions[])?.find(
		(p) => p.value === 'resolveLink',
	);
	expect(action?.routing?.request).toMatchObject({ method: 'GET', url: '/documents' });
	return action!.routing!;
}

describe('Craft document links', () => {
	it.each([app, web + '/', ' craftdocs://open?documentId=link-token&spaceId=spot '])(
		'matches the metadata instead of using a link token as an ID (%#)',
		async (link) => {
			const { ctx, request } = context();
			const result = await searchDocuments.call(ctx, link);
			expect(result.results).toEqual([
				expect.objectContaining({ name: 'Notebook', value: 'api-id' }),
			]);
			expect(request.mock.calls.map(([, o]) => o.qs)).toEqual([
				{ fetchMetadata: true },
				{ location: 'trash' },
			]);
			for (const [auth, o] of request.mock.calls) {
				expect(auth).toBe('craftDocumentsApi');
				expect(o).toMatchObject({ method: 'GET', url: 'https://example.invalid/api/documents' });
				expect(JSON.stringify(o)).not.toContain('link-token');
			}
		},
	);
	it('matches equivalent UUID spellings but preserves opaque token case', async () => {
		const key = 'c0dfc479-d227-445e-a141-19c23874b111';
		const { ctx } = context('selected', app, [
			{ ...page, clickableLink: app.replace('spot', key) },
		]);
		expect(
			(await searchDocuments.call(ctx, web.replace('spot', key.toUpperCase()))).results[0]?.value,
		).toBe('api-id');
		await expect(
			searchDocuments.call(
				ctx,
				web.replace('spot', key).toUpperCase().replace('/EDITOR/D/', '/editor/d/'),
			),
		).rejects.toThrow(/available|accessible/i);
	});
	it.each([
		'https://outside.invalid/editor/d/spot/link-token',
		web.replace('do/', 'do.evil/'),
		web + '?other=1',
		web + '#unsafe',
		app + '&documentId=extra',
		app + '&blockId=foo',
		app.replace('documentId', 'blockId'),
		'https://www.craft.do/s/abc',
		'craftdocs://open?spaceId=spot&documentId=',
		'https://docs.craft.do@evil.invalid/editor/d/spot/link-token',
	])('rejects unsupported links without sending any requests (%#)', async (link) => {
		const { ctx, request } = context();
		await expect(searchDocuments.call(ctx, link)).rejects.toThrow(/document link/i);
		expect(request).not.toHaveBeenCalled();
	});
	it.each([
		[[{ ...page, isDeleted: true }], []],
		[[page], [{ id: 'api-id' }]],
		[[{ ...page, clickableLink: app.replace('spot', 'other') }], []],
		[[{ ...page, clickableLink: undefined }], []],
		[[{ ...page, id: '' }], []],
		[[{ ...page, clickableLink: 'invalid' }], []],
		[[page, { ...page, id: 'duplicate' }], []],
	])('fails closed for missing, ambiguous or deleted targets (%#)', async (docs, trash) => {
		await expect(searchDocuments.call(context('space', web, docs, trash).ctx, web)).rejects.toThrow(
			/available|accessible|more than one|multiple/i,
		);
	});
	it.each(['selected', 'space'])(
		'provides a read-only lookup in version 2 for %s',
		async (scope) => {
			const routing = route(scope);
			const { ctx, request } = context(scope);
			const send = routing.send!.preSend![0] as (
				request: Partial<IHttpRequestOptions>,
			) => Promise<IHttpRequestOptions>;
			const receive = routing.output!.postReceive![0] as (
				items: INodeExecutionData[],
			) => Promise<INodeExecutionData[]>;
			const r = await send.call(ctx, { method: 'GET', url: '/documents' });
			expect(r.qs).toEqual({ fetchMetadata: true });
			const output = await receive.call(ctx, [
				{ json: { items: [decoy, page] }, pairedItem: { item: 2 } },
			]);
			expect(output).toEqual([{ json: page, pairedItem: { item: 2 } }]);
			expect(request).toHaveBeenCalledTimes(scope === 'space' ? 1 : 0);
			await expect(send.call(context(scope, '').ctx, {})).rejects.toThrow(/document link/i);
			await expect(receive.call(ctx, [{ json: {} }])).rejects.toThrow(/list/i);
		},
	);
	it('does not expose the new action or field in version 1', () => {
		const old = documentDescription.find(
			(p) => p.name === 'operation' && p.displayOptions?.show?.['@version']?.includes(1),
		);
		expect(old?.options?.map((x) => ('value' in x ? x.value : null))).toEqual(['list']);
		expect(
			documentDescription.find((p) => p.name === 'documentLink')?.displayOptions?.show,
		).toMatchObject({ '@version': [2], operation: ['resolveLink'] });
	});
});
