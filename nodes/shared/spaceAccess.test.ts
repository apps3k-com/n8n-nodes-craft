/* eslint-disable @n8n/community-nodes/no-restricted-imports -- vitest is only used during development */
import { describe, expect, it, vi } from 'vitest';
import type { ILoadOptionsFunctions, INodeProperties, IExecuteSingleFunctions } from 'n8n-workflow';
import { CraftDocuments } from '../CraftDocuments/CraftDocuments.node';
import { CraftDailyNotes } from '../CraftDailyNotes/CraftDailyNotes.node';
import { getDocuments, searchDocuments } from '../CraftDocuments/loadOptions/getDocuments';
import { searchTasks } from '../CraftDocuments/loadOptions/getTasks';

const docs = new CraftDocuments().description;
const daily = new CraftDailyNotes().description;

/** Use a fake transport only at the API boundary. */
function load(parameters: Record<string, unknown>, ...responses: unknown[]) {
	const send = vi.fn();
	for (const response of responses) {
		if (response instanceof Error) send.mockRejectedValueOnce(response);
		else send.mockResolvedValueOnce(response);
	}
	const context = {
		getCredentials: async () => ({ apiUrl: 'https://fixture.invalid' }),
		getNodeParameter: (name: string, fallback: unknown) => parameters[name] ?? fallback,
		helpers: { httpRequestWithAuthentication: send },
	} as unknown as ILoadOptionsFunctions;
	return { context, send };
}

describe('Choosing a document', () => {
	const list = {
		items: [
			{ id: 'live', title: 'Same name' },
			{ id: 'trash', title: 'Same name' },
			{ id: 'another', title: 'Flagged', isDeleted: true },
		],
	};
	it('subtracts the Space trash by ID before filtering by title or paginating', async () => {
		const { context, send } = load({ connectionScope: 'space' }, list, {
			items: [{ id: 'trash' }],
		});
		const result = await searchDocuments.call(context, 'same');
		expect(result.results.map(({ value }) => value)).toEqual(['live']);
		expect(send).toHaveBeenNthCalledWith(
			2,
			'craftDocumentsApi',
			expect.objectContaining({
				method: 'GET',
				url: 'https://fixture.invalid/documents',
				qs: { location: 'trash' },
			}),
		);
	});
	it('keeps the selected-document lookup to one request', async () => {
		const { context, send } = load({ connectionScope: 'selected' }, list);
		expect((await getDocuments.call(context)).map((o) => o.value)).toEqual(['live', 'trash']);
		expect(send).toHaveBeenCalledTimes(1);
	});
	it.each([{}, { items: [{}] }, new Error('Forbidden')])(
		'blocks unsafe choices if the trash lookup fails (%#)',
		async (trash) => {
			const { context } = load({ connectionScope: 'space' }, list, trash);
			await expect(getDocuments.call(context)).rejects.toThrow(/trash|forbidden/i);
		},
	);
	it('does not reintroduce a deleted UUID with a different case', async () => {
		const lower = '9e33878d-5b58-4076-a80c-c5272f862e44';
		const { context } = load(
			{ connectionScope: 'space' },
			{ items: [{ id: lower }] },
			{ items: [{ id: lower.toUpperCase() }] },
		);
		expect(await getDocuments.call(context)).toEqual([]);
	});
});

describe('Task scopes', () => {
	for (const op of ['get', 'update', 'delete']) {
		it('offers All in Space for ' + op + ' while keeping Active as default', () => {
			const scope = docs.properties.find(
				(p) => p.name === 'taskScope' && p.displayOptions?.show?.operation?.includes(op),
			);
			expect(scope?.options).toContainEqual(expect.objectContaining({ value: 'all' }));
			expect(scope?.default).toBe('active');
		});
	}
	it('does not advertise All on Daily Notes', () => {
		expect(daily.properties.find((p) => p.name === 'scope')?.options).not.toContainEqual(
			expect.objectContaining({ value: 'all' }),
		);
	});
	it('loads unscheduled tasks through the all scope in one call', async () => {
		const { context, send } = load(
			{ taskScope: 'all' },
			{ items: [{ id: 'task', markdown: 'No date' }] },
		);
		expect((await searchTasks.call(context)).results[0].value).toBe('task');
		expect(send).toHaveBeenCalledWith(
			'craftDocumentsApi',
			expect.objectContaining({ qs: { scope: 'all' } }),
		);
	});
});

for (const resource of ['search', 'collection']) {
	describe('Space ' + resource + ' document filtering', () => {
		const mode = docs.properties.find(
			(p) =>
				p.name === 'documentFilterMode' && p.displayOptions?.show?.resource?.includes(resource),
		)!;
		const route = mode.routing!;
		function execution(
			connectionScope: string,
			documentFilterMode = 'exclude',
			documentIds: unknown = ' a, c ',
		) {
			const parameters: Record<string, unknown> = {
				connectionScope,
				documentFilterMode,
				documentIds,
				filterByDocuments: true,
			};
			return {
				getNodeParameter: (key: string, fallback: unknown) => parameters[key] ?? fallback,
				getNode: () => ({ name: 'Test', typeVersion: 2 }),
			} as unknown as IExecuteSingleFunctions;
		}
		async function send(ctx: IExecuteSingleFunctions) {
			const req = {
				url: '/test',
				qs: {
					include: 'issue',
					documentIds: ['a', 'c'],
					documentFilterMode: ctx.getNodeParameter('documentFilterMode', ''),
				},
			};
			const fn = route.send?.preSend?.[0];
			return fn ? (await fn.call(ctx, req)).qs : req.qs;
		}
		async function receive(ctx: IExecuteSingleFunctions, data: unknown) {
			const fn = route.output?.postReceive?.[0];
			const input = [{ json: data }];
			return typeof fn === 'function' ? fn.call(ctx, input as never, {} as never) : input;
		}
		it('never sends excluded IDs as an inclusion filter in Space', async () => {
			expect(await send(execution('space'))).toEqual({ include: 'issue' });
			expect(await send(execution('space', 'include'))).toEqual({
				include: 'issue',
				documentIds: ['a', 'c'],
			});
		});
		it('keeps the native exclusion query for Selected Documents', async () => {
			expect(await send(execution('selected'))).toMatchObject({
				documentIds: ['a', 'c'],
				documentFilterMode: 'exclude',
			});
		});
		it.each(['a,c', '["a", "c"]', ['a', 'c']])(
			'filters every occurrence by parent document and preserves other fields (%#)',
			async (ids) => {
				const data = {
					items: ['a', 'b', 'a', 'c'].map((documentId) => ({ documentId })),
					extra: true,
				};
				expect(await receive(execution('space', 'exclude', ids), data)).toEqual([
					{ json: { items: [{ documentId: 'b' }], extra: true } },
				]);
				expect(await receive(execution('space', 'include', ids), data)).toEqual([{ json: data }]);
			},
		);
		it('does not pass on results that cannot be safely assigned', async () => {
			await expect(
				receive(execution('space'), { items: [{ id: 'item-without-document' }] }),
			).rejects.toThrow(/document/i);
			await expect(receive(execution('space'), {})).rejects.toThrow(/filter|result/i);
		});
	});
}

describe('Search returns complete matches only on request', () => {
	for (const type of [docs, daily]) {
		for (const key of ['searchOptions', 'searchAdditionalOptions']) {
			it(type.name + ' ' + key + ' offers the documented fetchBlocks query', () => {
				const options = type.properties.find((p) => p.name === key)?.options as INodeProperties[];
				const field = options.find((p) => p.name === 'fetchBlocks');
				expect(field?.default).toBe(false);
				expect(field?.routing?.send).toMatchObject({ type: 'query', property: 'fetchBlocks' });
				expect(options.find((p) => p.name === 'fetchMetadata')).toBeUndefined();
			});
		}
	}
});
