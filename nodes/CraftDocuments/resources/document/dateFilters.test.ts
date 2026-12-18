/* eslint-disable @n8n/community-nodes/no-restricted-imports -- tests only */
import { describe, it, expect } from 'vitest';
import type { IExecuteSingleFunctions, INodePropertyOptions } from 'n8n-workflow';
import { documentDescription } from './index';

function operation(scope: string, v = 2) {
	const op = documentDescription.find(
		(p) =>
			p.name === 'operation' &&
			p.displayOptions?.show?.['@version']?.includes(v) &&
			(v === 1 || p.displayOptions?.show?.connectionScope?.includes(scope)),
	);
	return (op?.options as INodePropertyOptions[])?.find((o) => o.value === 'list');
}
async function send(filters: Record<string, unknown>, location = '') {
	const pre = operation('space')?.routing?.send?.preSend?.[0];
	if (!pre) throw new Error('Missing document list handler');
	const ctx = {
		getNodeParameter: (name: string, def: unknown) =>
			name === 'dateFilters' ? filters : name === 'location' ? location : def,
	} as IExecuteSingleFunctions;
	return (await pre.call(ctx, { method: 'GET', url: '/documents', qs: { fetchMetadata: true } }))
		.qs;
}
describe('Space document dates', () => {
	it('optionally removes Trash without changing the saved List default or explicit Trash requests', async () => {
		const field = documentDescription.find((p) => p.name === 'hideTrash');
		expect(field?.default).toBe(false);
		expect(field?.displayOptions?.show?.connectionScope).toEqual(['space']);
		const post = operation('space')?.routing?.output?.postReceive?.[0];
		if (typeof post !== 'function') throw new Error('Missing document filter');
		const rows = [{ id: 'one' }, { id: 'two' }, { id: 'three', isDeleted: true }];
		for (const [enabled, location, count] of [
			[false, '', 3],
			[true, '', 1],
			[true, 'trash', 3],
		] as const) {
			let reads = 0;
			const params: Record<string, unknown> = {
				hideTrash: enabled,
				location,
				connectionScope: 'space',
			};
			const ctx = {
				getNodeParameter: (name: string, def: unknown) => params[name] ?? def,
				getCredentials: async () => ({ apiUrl: 'https://example.invalid' }),
				helpers: {
					httpRequestWithAuthentication: async () => {
						reads++;
						return { items: [{ id: 'two' }] };
					},
				},
			} as unknown as IExecuteSingleFunctions;
			const result = await post.call(
				ctx,
				[{ json: { items: rows, source: 'docs' }, pairedItem: { item: 4 } }],
				{} as never,
			);
			expect(result).toEqual([
				{ json: { items: rows.slice(0, count), source: 'docs' }, pairedItem: { item: 4 } },
			]);
			expect(reads).toBe(count === 1 ? 1 : 0);
		}
	});
	it('exposes all six inclusive document boundaries on the Space list only', () => {
		const field = documentDescription.find((p) => p.name === 'dateFilters');
		expect(field?.displayOptions?.show).toMatchObject({
			operation: ['list'],
			connectionScope: ['space'],
			'@version': [2],
		});
		expect(field?.options?.map((x) => x.name).sort()).toEqual([
			'createdDateGte',
			'createdDateLte',
			'dailyNoteDateGte',
			'dailyNoteDateLte',
			'lastModifiedDateGte',
			'lastModifiedDateLte',
		]);
		expect(operation('selected')?.routing?.send).toBeUndefined();
		expect(operation('selected', 1)?.routing?.send).toBeUndefined();
	});
	it('keeps metadata and existing filter values, dropping blank and unknown options', async () => {
		expect(
			await send({
				createdDateGte: ' yesterday ',
				createdDateLte: 'today',
				lastModifiedDateGte: '2028-02-29',
				lastModifiedDateLte: '',
				unexpected: 'test',
			}),
		).toEqual({
			fetchMetadata: true,
			createdDateGte: 'yesterday',
			createdDateLte: 'today',
			lastModifiedDateGte: '2028-02-29',
		});
		expect(await send({})).toEqual({ fetchMetadata: true });
	});
	it('handles a single day and avoids silently using the wrong location', async () => {
		const p = { dailyNoteDateGte: 'today', dailyNoteDateLte: 'today' };
		expect(await send(p, 'daily_notes')).toEqual({ ...p, fetchMetadata: true });
		await expect(send(p, 'templates')).rejects.toThrow(/Daily Notes/);
	});
	it.each([
		[{ createdDateGte: '2026-02-29' }, /created/i],
		[{ createdDateGte: '2026-03-16', createdDateLte: '2026-03-15' }, /before|earlier/i],
		[{ lastModifiedDateGte: 'tomorrow', lastModifiedDateLte: 'yesterday' }, /before|earlier/i],
		[{ lastModifiedDateLte: '2026-02-20T20:01:00Z' }, /modified/i],
	])(
		'rejects invalid dates and reversed ranges before the request (%#)',
		async (input, pattern) => {
			await expect(send(input)).rejects.toThrow(pattern);
		},
	);
});
