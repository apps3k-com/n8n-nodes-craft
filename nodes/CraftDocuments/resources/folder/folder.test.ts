/* eslint-disable @n8n/community-nodes/no-restricted-imports -- tests only */
import { describe, it, expect } from 'vitest';
import { NodeHelpers } from 'n8n-workflow';
import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	INodeParameters,
	INodePropertyOptions,
} from 'n8n-workflow';
import { CraftDocuments } from '../../CraftDocuments.node';

const node = new CraftDocuments();
const folder = (id: string, name: string, folders: IDataObject[] = [], documentCount = 0) => ({
	id,
	name,
	folders,
	documentCount,
});
const leaf = folder('b', 'Seedlings');
const parent = folder('a', 'Garden', [leaf]);
const other = folder('c', 'Home');
const builtIns = ['unsorted', 'templates', 'trash', 'daily_notes'].map((id) => folder(id, id));
const tree = { items: [...builtIns, parent, other] };
const loc = (value: string) => ({ mode: 'list', value });

function setup(
	operation: string,
	options: INodeParameters = {},
	responses: unknown[] = [],
	batch = 1,
	version = 2,
) {
	const params: INodeParameters = {
		resource: 'folder',
		operation,
		connectionScope: 'space',
		folderName: ' Herbs ',
		sourceFolder: loc('b'),
		...options,
	};
	const { description } = node.getNodeType(version);
	const fields = description.properties.filter((p) =>
		NodeHelpers.displayParameter(params, p, { typeVersion: version }, description),
	);
	const op = (fields.find((p) => p.name === 'operation')?.options as INodePropertyOptions[])?.find(
		(o) => o.value === operation,
	);
	const calls: IHttpRequestOptions[] = [];
	const ctx = {
		getNodeParameter: (name: string, fallback: unknown) => params[name] ?? fallback,
		getNode: () => ({ typeVersion: version }),
		getExecuteData: () => ({ data: { main: [Array(batch).fill({ json: {} })] } }),
		getCredentials: async () => ({ apiUrl: 'https://test.invalid/api/' }),
		helpers: {
			httpRequestWithAuthentication: async (credential: string, req: IHttpRequestOptions) => {
				expect(credential).toBe('craftDocumentsApi');
				calls.push(req);
				const value = responses.shift();
				if (value instanceof Error) throw value;
				if (!value) throw new Error('Unexpected request');
				return value;
			},
		},
	} as unknown as IExecuteSingleFunctions;
	return {
		op,
		fields,
		calls,
		ctx,
		async search(method: string) {
			const fn = node.methods.listSearch[method as keyof typeof node.methods.listSearch];
			if (!fn) throw new Error('Missing selector');
			return fn.call(ctx as unknown as ILoadOptionsFunctions, '');
		},
		async run(json: IDataObject = tree) {
			const fn = op?.routing?.output?.postReceive?.[0];
			if (typeof fn !== 'function') throw new Error('Missing action');
			return (await fn.call(ctx, [{ json, pairedItem: { item: 2 } }], {} as never))[0];
		},
	};
}
describe('Space folder actions', () => {
	it.each([
		['create', 'writeFolderCreate'],
		['move', 'writeFolderMove'],
		['deleteEmpty', 'writeFolderDelete'],
	])('restricts %s to v2 Space with a separate opt-in', (action, key) => {
		for (const [scope, v] of [
			['selected', 2],
			['space', 1],
		] as const)
			expect(setup(action, { connectionScope: scope }, [], 1, v).op).toBeUndefined();
		const a = setup(action);
		expect(a.op?.routing?.request).toEqual({ method: 'GET', url: '/folders' });
		expect(a.fields.filter((p) => p.name.startsWith('writeFolder'))).toMatchObject([
			{ name: key, default: false, noDataExpression: true },
		]);
	});
	it('offers paths without the source or its descendants, or only empty folders for deletion', async () => {
		const p = setup('move', { sourceFolder: loc('a') }, [tree, tree]);
		expect((await p.search('searchFolderParents')).results.map((r) => r.name)).toEqual(['Home']);
		expect((await p.search('searchEmptyFolders')).results.map((r) => r.name)).toEqual([
			'Garden / Seedlings',
			'Home',
		]);
	});
	it('previews the complete path without writing, even if a different switch was left on', async () => {
		const p = setup('create', {
			folderLevel: 'inside',
			parentFolder: loc('b'),
			writeFolderMove: true,
		});
		expect(await p.run()).toMatchObject({
			json: { path: 'Garden / Seedlings / Herbs', name: 'Herbs', preview: true, written: false },
			pairedItem: { item: 2 },
		});
		expect(p.calls).toEqual([]);
	});
	it.each([false, true])('creates and reads back one folder, nested %s', async (nested) => {
		const fresh = { id: 'd', name: 'Herbs', ...(nested ? { parentFolderId: 'c' } : {}) };
		const child = folder('d', 'Herbs');
		const p = setup(
			'create',
			{ folderLevel: nested ? 'inside' : 'root', parentFolder: loc('c'), writeFolderCreate: true },
			[
				{ items: [fresh] },
				{ items: [parent, ...(nested ? [folder('c', 'Home', [child])] : [other, child])] },
			],
		);
		expect((await p.run()).json).toMatchObject({
			written: true,
			preview: false,
			id: 'd',
			path: nested ? 'Home / Herbs' : 'Herbs',
		});
		expect(p.calls).toHaveLength(2);
		expect(p.calls[0]).toMatchObject({
			method: 'POST',
			url: 'https://test.invalid/api/folders',
			body: { folders: [{ name: 'Herbs', ...(nested ? { parentFolderId: 'c' } : {}) }] },
		});
		expect(p.calls[1]).toMatchObject({ method: 'GET', url: 'https://test.invalid/api/folders' });
	});
	it.each([true, false])('moves by exact ID and confirms parent, nested %s', async (nested) => {
		const destination = nested ? { parentFolderId: 'c' } : { destination: 'root' };
		const p = setup(
			'move',
			{ folderLevel: nested ? 'inside' : 'root', parentFolder: loc('c'), writeFolderMove: true },
			[
				{ items: [{ id: 'b', destination }] },
				{
					items: [
						folder('a', 'Garden'),
						...(nested ? [folder('c', 'Home', [leaf])] : [other, leaf]),
					],
				},
			],
		);
		expect((await p.run()).json).toMatchObject({
			written: true,
			id: 'b',
			sourcePath: 'Garden / Seedlings',
			path: nested ? 'Home / Seedlings' : 'Seedlings',
		});
		expect(p.calls[0]).toMatchObject({
			method: 'PUT',
			url: 'https://test.invalid/api/folders/move',
			body: { folderIds: ['b'], destination },
		});
		expect(p.calls).toHaveLength(2);
	});
	it('does not repeat a move to the same parent', async () => {
		const p = setup('move', {
			folderLevel: 'inside',
			parentFolder: loc('a'),
			writeFolderMove: true,
		});
		expect((await p.run()).json).toMatchObject({ unchanged: true, written: false });
		expect(p.calls).toEqual([]);
	});
	it.each(['a', 'b'])('prevents moving a parent into %s', async (target) => {
		const p = setup('move', {
			folderLevel: 'inside',
			sourceFolder: loc('a'),
			parentFolder: loc(target),
			writeFolderMove: true,
		});
		await expect(p.run()).rejects.toThrow(/itself|subfolder/i);
		expect(p.calls).toEqual([]);
	});
	it.each(['templates', 'daily_notes', 'trash', 'unsorted', 'gone', ''])(
		'rejects system or missing folder %s in every role',
		async (value) => {
			for (const action of ['create', 'move', 'deleteEmpty']) {
				const p = setup(action, {
					folderLevel: 'inside',
					sourceFolder: loc(value),
					parentFolder: loc(value),
				});
				await expect(p.run()).rejects.toThrow(/choose|available/i);
				expect(p.calls).toEqual([]);
			}
		},
	);
	it.each([' ', 'a\nb', 'Garden', '  garden  '])(
		'refuses invalid or duplicate names: %j',
		async (folderName) => {
			const p = setup('create', { folderName, writeFolderCreate: true });
			await expect(p.run()).rejects.toThrow(/name|line/i);
			expect(p.calls).toEqual([]);
		},
	);
	it('refuses a move when the destination already contains the same name', async () => {
		const p = setup('move', { writeFolderMove: true });
		await expect(p.run({ items: [parent, folder('d', 'seedlings')] })).rejects.toThrow(/name/i);
		expect(p.calls).toEqual([]);
	});
	it.each([
		{ items: null },
		{ items: [parent, leaf] },
		{ items: [{ ...leaf, documentCount: undefined }] },
		{ items: [{ ...leaf, folders: null }] },
		{ ...tree, hasMore: true },
		{ ...tree, errors: ['failed'] },
	])('rejects an incomplete or ambiguous tree', async (data) => {
		const p = setup('create', { writeFolderCreate: true });
		await expect(p.run(data)).rejects.toThrow(/folder list/i);
		expect(p.calls).toEqual([]);
	});
	it('blocks multiple inputs before writing', async () => {
		const p = setup('move', { writeFolderMove: true }, [], 2);
		await expect(p.run()).rejects.toThrow(/one/i);
		expect(p.calls).toEqual([]);
	});
	it('does not report success when the API confirms the wrong parent or readback differs', async () => {
		for (const responses of [
			[{ items: [{ id: 'b', destination: { parentFolderId: 'a' } }] }],
			[{ items: [{ id: 'b', destination: { destination: 'root' } }] }, tree],
		]) {
			const p = setup('move', { writeFolderMove: true }, responses);
			await expect(p.run()).rejects.toThrow(/check.*Craft/i);
			expect(p.calls.filter((c) => c.method === 'PUT')).toHaveLength(1);
		}
	});
	it('previews the exact deletion path and never accepts a different path', async () => {
		const p = setup('deleteEmpty', { writeFolderMove: true });
		expect((await p.run()).json).toMatchObject({
			path: 'Garden / Seedlings',
			written: false,
			preview: true,
		});
		expect(p.calls).toEqual([]);
		const bad = setup('deleteEmpty', { writeFolderDelete: true, confirmFolderPath: 'Seedlings' });
		await expect(bad.run()).rejects.toThrow(/path/i);
		expect(bad.calls).toEqual([]);
	});
	it.each([parent, folder('a', 'Garden', [], 1)])(
		'blocks folders containing a child or document',
		async (target) => {
			const p = setup('deleteEmpty', {
				sourceFolder: loc('a'),
				writeFolderDelete: true,
				confirmFolderPath: 'Garden',
			});
			await expect(p.run({ items: [target] })).rejects.toThrow(/empty/i);
			expect(p.calls).toEqual([]);
		},
	);
	it.each([
		[{ items: [{ id: 'doc' }] }, tree],
		[{ items: [] }, { items: [leaf] }],
		[{ items: [] }, { items: [folder('a', 'Garden', [folder('b', 'Seedlings', [], 1)])] }],
	])('checks documents and the tree for last-minute changes', async (docs, fresh) => {
		const p = setup(
			'deleteEmpty',
			{ writeFolderDelete: true, confirmFolderPath: 'Garden / Seedlings' },
			[docs, fresh],
		);
		await expect(p.run()).rejects.toThrow(/empty|changed/i);
		expect(p.calls.every((r) => r.method === 'GET')).toBe(true);
	});
	it('rejects a path shared by a top-level name and a nested folder', async () => {
		const p = setup('deleteEmpty', {
			writeFolderDelete: true,
			confirmFolderPath: 'Garden / Seedlings',
		});
		await expect(
			p.run({ items: [parent, folder('second', 'Garden / Seedlings')] }),
		).rejects.toThrow(/path/i);
		expect(p.calls).toEqual([]);
	});
	it.each([{ nextPageToken: 'more' }, { nextPage: 2 }, { total: 1 }])(
		'refuses deletion with a partial document response %j',
		async (pagination) => {
			const p = setup(
				'deleteEmpty',
				{ writeFolderDelete: true, confirmFolderPath: 'Garden / Seedlings' },
				[
					{ items: [], ...pagination },
					tree,
					{ items: ['b'] },
					{ items: [folder('a', 'Garden'), other] },
				],
			);
			await expect(p.run()).rejects.toThrow(/complete document list/i);
			expect(p.calls.map((c) => c.method)).toEqual(['GET']);
		},
	);
	it.each([
		[{ items: ['other'] }, { items: [] }],
		[{ items: ['b'] }, tree],
		[{ items: ['b'] }, { items: [] }],
		[{ items: ['b'] }, { items: [folder('a', 'Garden')], nextPage: 2 }],
	])('treats a wrong deletion receipt or missing siblings as uncertain', async (receipt, after) => {
		const p = setup(
			'deleteEmpty',
			{ writeFolderDelete: true, confirmFolderPath: 'Garden / Seedlings' },
			[{ items: [] }, tree, receipt, after],
		);
		await expect(p.run()).rejects.toThrow(/check.*Craft/i);
		expect(p.calls.filter((c) => c.method === 'DELETE')).toHaveLength(1);
	});
	it('deletes only an empty folder by ID and verifies it disappeared', async () => {
		const p = setup(
			'deleteEmpty',
			{ writeFolderDelete: true, confirmFolderPath: 'Garden / Seedlings' },
			[{ items: [] }, tree, { items: ['b'] }, { items: [folder('a', 'Garden'), other] }],
		);
		expect((await p.run()).json).toMatchObject({
			id: 'b',
			written: true,
			path: 'Garden / Seedlings',
		});
		expect(p.calls.map((c) => c.method)).toEqual(['GET', 'GET', 'DELETE', 'GET']);
		expect(p.calls[0]).toMatchObject({
			url: 'https://test.invalid/api/documents',
			qs: { folderId: 'b' },
		});
		expect(p.calls[2].body).toEqual({ folderIds: ['b'] });
	});
	it('keeps remote errors out of uncertain write results', async () => {
		const p = setup('create', { writeFolderCreate: true }, [
			Object.assign(new Error('private data'), { statusCode: 429 }),
		]);
		await expect(p.run()).rejects.toThrow(/rate limit/i);
		expect(p.calls).toHaveLength(1);
	});
});
