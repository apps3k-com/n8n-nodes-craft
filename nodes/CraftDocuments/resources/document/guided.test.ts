/* eslint-disable @n8n/community-nodes/no-restricted-imports -- vitest is a dev dependency */
import { describe, expect, it } from 'vitest';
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
const trash = { id: 'old', title: 'Garden', lastModifiedAt: '2026-03-03T08:13:59Z' };
const daily = { id: 'day', title: 'Tuesday', dailyNoteDate: '2026-03-03' };
const live = { id: 'live', title: 'Garden' };
const folder = { id: 'work', name: 'Work', folders: [{ id: 'home', name: 'Home' }] };
const list = (...items: IDataObject[]) => ({ items });
function setup(
	operation: string,
	overrides: INodeParameters = {},
	responses: unknown[] = [],
	batch = 1,
	version = 2,
) {
	const params: INodeParameters = {
		resource: 'document',
		connectionScope: 'space',
		operation,
		trashDocumentId: { mode: 'list', value: 'old' },
		...overrides,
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
		getExecuteData: () => ({
			data: { main: [Array.from({ length: batch }, () => ({ json: {} }))] },
		}),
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
		async search(filter = '', token?: string) {
			const searcher = node.methods.listSearch.searchTrashDocuments;
			if (!searcher) throw new Error('Missing trash selector');
			return searcher.call(ctx as unknown as ILoadOptionsFunctions, filter, token);
		},
		async run(json: IDataObject = list(trash)) {
			const fn = op?.routing?.output?.postReceive?.[0];
			if (typeof fn !== 'function') throw new Error('Missing action');
			return (await fn.call(ctx, [{ json, pairedItem: { item: 3 } }], {} as never))[0];
		},
	};
}
describe('Restore from Trash', () => {
	it('exposes an explicit Trash picker and preview only in Space v2', () => {
		const { op, fields } = setup('restore', { destinationType: 'folder' });
		expect(op?.routing?.request).toMatchObject({
			method: 'GET',
			url: '/documents',
			qs: { location: 'trash', fetchMetadata: true },
		});
		const field = fields.find((f) => f.name === 'trashDocumentId');
		expect(field?.modes?.[0].typeOptions?.searchListMethod).toBe('searchTrashDocuments');
		expect(fields.filter((f) => f.name === 'folderId')).toHaveLength(1);
		expect(fields.filter((f) => f.name === 'documentId')).toHaveLength(0);
		expect(fields.find((f) => f.name === 'writeRestore')).toMatchObject({
			default: false,
			noDataExpression: true,
		});
		expect(setup('restore', { connectionScope: 'selected' }).op).toBeUndefined();
		expect(setup('restore', {}, [], 1, 1).op).toBeUndefined();
	});
	it('lists Trash only with dates and IDs to distinguish equal titles, skipping daily notes', async () => {
		const { calls, search } = setup('restore', {}, [
			list(trash, { ...live, lastModifiedAt: '2026-02-01T10:00:00Z' }, daily),
		]);
		const result = await search('gArD');
		expect(calls[0]).toMatchObject({
			url: 'https://test.invalid/api/documents',
			method: 'GET',
			qs: { location: 'trash', fetchMetadata: true },
		});
		expect(result.results).toHaveLength(2);
		expect(result.results[0]).toMatchObject({ value: 'old', name: 'Garden' });
		expect(result.results[0].description).toContain('2026-03-03');
		expect(result.results[0].description).toContain('old');
	});
	it('pages and searches by ID without trusting invalid cursors', async () => {
		const rows = Array.from({ length: 102 }, (_, i) => ({ ...trash, id: 'gone-' + i }));
		const { search } = setup('restore', {}, [list(...rows), list(...rows), list(...rows)]);
		const first = await search();
		expect(first.results).toHaveLength(100);
		expect((await search('', String(first.paginationToken))).results).toHaveLength(2);
		expect((await search('gone-100')).results).toHaveLength(1);
		await expect(search('', '-1')).rejects.toThrow(/page|search/i);
	});
	it('previews the selected title and exact folder path', async () => {
		const { run, calls } = setup(
			'restore',
			{ destinationType: 'folder', folderId: { value: 'home' } },
			[list(folder)],
		);
		expect(await run()).toMatchObject({
			pairedItem: { item: 3 },
			json: {
				action: 'restore',
				id: 'old',
				title: 'Garden',
				destination: 'Work / Home',
				written: false,
				preview: true,
			},
		});
		expect(calls.map((r) => r.method)).toEqual(['GET']);
	});
	it.each([
		['unsorted', { destination: 'unsorted' }],
		['templates', { destination: 'templates' }],
	] as const)('restores into %s and checks both lists', async (location, destination) => {
		const { run, calls } = setup('restore', { writeRestore: true, destinationType: location }, [
			list({ id: 'old', destination }),
			list(live),
			list(trash),
		]);
		expect(await run()).toMatchObject({ json: { written: true, preview: false, id: 'old' } });
		expect(calls).toMatchObject([
			{
				method: 'PUT',
				url: 'https://test.invalid/api/documents/move',
				body: { documentIds: ['old'], destination },
			},
			{ method: 'GET', qs: { location: 'trash' } },
			{ method: 'GET', qs: { location } },
		]);
	});
	it('does not trust an earlier selection or a partial list', async () => {
		for (const data of [
			list(live),
			list({ ...daily, id: 'old' }),
			list(trash, trash),
			list({ id: '' }),
			{ items: [trash], hasMore: true },
			{ items: [trash], errors: ['bad'] },
			{ items: [trash], total: 2 },
			{ items: 'no' },
		]) {
			const { run, calls } = setup('restore', { writeRestore: true });
			await expect(run(data)).rejects.toThrow(/trash|document|daily note/i);
			expect(calls).toHaveLength(0);
		}
	});
	it.each(['missing', 'trash', 'daily_notes'])(
		'rejects unknown or built-in folders (%s)',
		async (id) => {
			const { run, calls } = setup(
				'restore',
				{ writeRestore: true, destinationType: 'folder', folderId: id },
				[list(folder, { id: 'daily_notes', name: 'Daily Notes' }, { id: 'trash', name: 'Trash' })],
			);
			await expect(run()).rejects.toThrow(/folder/i);
			expect(calls.some((r) => r.method !== 'GET')).toBe(false);
		},
	);
	it('rejects bulk changes, missing IDs and unsupported destinations', async () => {
		for (const [params, batch] of [
			[{}, 2],
			[{ trashDocumentId: '' }, 1],
			[{ destinationType: 'trash' }, 1],
		] as const) {
			const { run, calls } = setup('restore', { writeRestore: true, ...params }, [], batch);
			await expect(run()).rejects.toThrow(/one|select|choose|destination|required/i);
			expect(calls).toHaveLength(0);
		}
	});
	it.each([
		[list(live)],
		[list(trash), list(trash), list(trash)],
		[list(trash), list(), list(live)],
		[new Error('Server error with private details')],
	])('reports unconfirmed moves clearly (%#)', async (...responses) => {
		const { run } = setup('restore', { writeRestore: true }, responses);
		await expect(run()).rejects.toThrow(/check.+craft|check.+trash/i);
	});
});

const project = {
	title: '  Garden  ',
	introduction: '## Start\n\nChoose a site.',
	projectTasks: {
		task: [
			{ text: 'Buy seeds', scheduleDate: 'tomorrow', deadlineDate: '2027-02-04' },
			{ text: 'Water' },
		],
	},
};
const created = {
	id: 'new',
	title: 'Garden',
	clickableLink: 'craftdocs://open?spaceId=test&documentId=token',
};
const createdBlocks = list({ id: 'b1' }, { id: 'b2' });
const createdTasks = list({ id: 't1' }, { id: 't2' });
describe('Create Project', () => {
	it('starts in preview and exposes only Space v2 controls', () => {
		const { op, fields } = setup('createProject', { destinationType: 'folder' });
		expect(op?.routing?.request).toMatchObject({ method: 'GET', url: '/documents' });
		for (const name of [
			'title',
			'introduction',
			'destinationType',
			'folderId',
			'projectTasks',
			'writeProject',
		])
			expect(fields.filter((f) => f.name === name)).toHaveLength(1);
		expect(fields.find((f) => f.name === 'writeProject')).toMatchObject({
			default: false,
			noDataExpression: true,
		});
		expect(fields.find((f) => f.name === 'projectTasks')).toMatchObject({
			type: 'fixedCollection',
			typeOptions: { multipleValues: true },
		});
		expect(setup('createProject', { connectionScope: 'selected' }).op).toBeUndefined();
		expect(setup('createProject', {}, [], 1, 1).op).toBeUndefined();
		expect(setup('create').fields.map((f) => f.name)).not.toContain('writeProject');
	});
	it('previews tasks and the introduction without writing, ignoring title matches in Trash', async () => {
		const { run, calls } = setup('createProject', project, [list(trash)]);
		const result = await run(list(trash));
		expect(result.json).toMatchObject({
			action: 'createProject',
			title: 'Garden',
			preview: true,
			written: false,
			destination: 'Unsorted',
			introduction: project.introduction,
			taskCount: 2,
			tasks: [{ text: 'Buy seeds', scheduleDate: 'tomorrow' }, { text: 'Water' }],
		});
		expect(calls.map((x) => x.method)).toEqual(['GET']);
	});
	it('adds tasks first and places the introduction above them using the confirmed document ID', async () => {
		const { run, calls } = setup('createProject', { ...project, writeProject: true }, [
			list(trash),
			list(created),
			createdTasks,
			createdBlocks,
		]);
		const result = await run();
		expect(result).toMatchObject({
			pairedItem: { item: 3 },
			json: {
				id: 'new',
				clickableLink: created.clickableLink,
				written: true,
				preview: false,
				blockIds: ['b1', 'b2'],
				taskIds: ['t1', 't2'],
			},
		});
		expect(calls).toMatchObject([
			{ method: 'GET', qs: { location: 'trash' } },
			{
				method: 'POST',
				url: 'https://test.invalid/api/documents',
				body: { documents: [{ title: 'Garden' }], destination: { destination: 'unsorted' } },
			},
			{
				method: 'POST',
				url: 'https://test.invalid/api/tasks',
				body: {
					tasks: [
						{
							markdown: 'Buy seeds',
							location: { type: 'document', documentId: 'new' },
							taskInfo: { scheduleDate: 'tomorrow', deadlineDate: '2027-02-04' },
						},
						{ markdown: 'Water', location: { type: 'document', documentId: 'new' } },
					],
				},
			},
			{
				method: 'POST',
				url: 'https://test.invalid/api/blocks',
				body: { markdown: project.introduction, position: { position: 'start', pageId: 'new' } },
			},
		]);
		expect(calls[2].body).toHaveProperty('tasks.1', {
			markdown: 'Water',
			location: { type: 'document', documentId: 'new' },
		});
	});
	it('can create only tasks in a folder without writing an empty introduction', async () => {
		const { run, calls } = setup(
			'createProject',
			{
				...project,
				writeProject: true,
				introduction: '',
				destinationType: 'folder',
				folderId: { value: 'home' },
			},
			[list(folder), list(trash), list(created), createdTasks],
		);
		expect((await run()).json).toMatchObject({
			destination: 'Work / Home',
			blockIds: [],
			taskCount: 2,
		});
		expect(calls.filter((c) => c.method === 'POST').map((c) => c.body)).toMatchObject([
			{ destination: { folderId: 'home' } },
			{ tasks: project.projectTasks.task.map((t) => ({ markdown: t.text })) },
		]);
	});
	it('can create an introduction without tasks', async () => {
		const { run, calls } = setup(
			'createProject',
			{ ...project, writeProject: true, projectTasks: {} },
			[list(created), createdBlocks],
		);
		expect((await run(list())).json).toMatchObject({ taskCount: 0, taskIds: [] });
		expect(calls.map((x) => x.method)).toEqual(['POST', 'POST']);
	});
	it('blocks another run with an active title regardless of case, location and outer spaces', async () => {
		const { run, calls } = setup('createProject', { ...project, writeProject: true }, [
			list(trash),
		]);
		await expect(run(list(trash, { ...live, title: '  GARDEN  ' }))).rejects.toThrow(
			/already|different title/i,
		);
		expect(calls.filter((x) => x.method !== 'GET')).toHaveLength(0);
	});
	it.each([
		[{ title: ' ' }, /title/i],
		[{ title: 'one\ntwo' }, /title/i],
		[{ introduction: '', projectTasks: {} }, /intro|task/i],
		[{ projectTasks: { task: [{ text: ' ' }] } }, /task/i],
		[{ projectTasks: { task: [{ text: 'Test', scheduleDate: '2027-02-29' }] } }, /date/i],
		[
			{
				projectTasks: { task: [{ text: 'Test', scheduleDate: 'tomorrow', deadlineDate: 'today' }] },
			},
			/deadline/i,
		],
		[
			{
				projectTasks: {
					task: [{ text: 'Test', scheduleDate: '2027-04-04', deadlineDate: '2027-02-02' }],
				},
			},
			/deadline/i,
		],
		[{ projectTasks: { task: new Array(21).fill({ text: 'Test' }) } }, /20/],
		[{ destinationType: 'templates' }, /folder|unsorted/i],
		[{ projectTasks: { task: 'x' } }, /task/i],
	] satisfies Array<[INodeParameters, RegExp]>)(
		'rejects invalid input before writing (%#)',
		async (fields, reason) => {
			const { run, calls } = setup('createProject', { ...project, writeProject: true, ...fields });
			await expect(run(list())).rejects.toThrow(reason);
			expect(calls).toEqual([]);
		},
	);
	it('blocks multiple inputs before any writes', async () => {
		const { run, calls } = setup('createProject', { ...project, writeProject: true }, [], 2);
		await expect(run(list())).rejects.toThrow(/one document/i);
		expect(calls).toEqual([]);
	});
	it.each([
		[list(trash), list(live)],
		[list(trash), list(), list(created)],
		[list(trash), list({ ...created, title: 'Unexpected' })],
		[list(trash), list({ ...created, id: trash.id })],
		[list(trash), list(created), list()],
		[list(trash), list(created), new Error('Private error')],
		[list(trash), list(created), list({ id: 't1' })],
		[list(trash), list(created), { items: [{ id: 't1' }, { id: 't2' }], error: 'bad' }],
	])('gives recovery guidance on partial or unconfirmed writes (%#)', async (...responses) => {
		const { run, calls } = setup('createProject', { ...project, writeProject: true }, responses);
		await expect(run(list(trash, { ...live, title: 'Existing' }))).rejects.toThrow(
			/check.+craft|check.+document/i,
		);
		expect(calls.some((r) => r.method === 'DELETE')).toBe(false);
		expect(calls.filter((r) => r.method === 'POST' && r.url.endsWith('/documents'))).toHaveLength(
			1,
		);
	});
});

describe('Recovering after a Craft write', () => {
	it.each([
		[429, /wait/i],
		[403, /permission|access/i],
		[401, /credential|connection/i],
	])('gives safe advice for HTTP %s', async (status, reason) => {
		const error = Object.assign(new Error('private data'), { response: { status } });
		const { run } = setup('restore', { writeRestore: true }, [error]);
		await expect(run()).rejects.toThrow(reason);
	});
	it('only reports the confirmed document and the stage on a partial project write', async () => {
		const { run } = setup('createProject', { ...project, writeProject: true }, [
			list(created),
			createdTasks,
			Object.assign(new Error('private data'), { statusCode: 429 }),
		]);
		await expect(run(list())).rejects.toThrow(/introduction.+new.+wait/i);
	});
});

it('does not carry a write switch into a different document action', async () => {
	const restore = setup('restore', { writeChanges: true, writeProject: true });
	expect((await restore.run()).json).toMatchObject({ preview: true, written: false });
	const create = setup('createProject', { ...project, writeChanges: true, writeRestore: true });
	expect((await create.run(list())).json).toMatchObject({ preview: true, written: false });
});

describe('write target confirmation', () => {
	it('confirms the exact folder even when matching recursive lists include subfolders', async () => {
		const { run, calls } = setup(
			'restore',
			{ writeRestore: true, destinationType: 'folder', folderId: 'home' },
			[list(folder), list({ id: 'old', destination: { folderId: 'home' } }), list(), list(trash)],
		);
		expect((await run()).json).toMatchObject({ written: true, destination: 'Work / Home' });
		expect(calls.at(-1)?.qs).toEqual({ folderId: 'home' });
	});
	it.each([{ folderId: 'other' }, { destination: 'trash' }, {}, null])(
		'rejects a conflicting or absent move destination (%#)',
		async (destination) => {
			const { run } = setup(
				'restore',
				{ writeRestore: true, destinationType: 'folder', folderId: 'home' },
				[list(folder), list({ id: 'old', destination }), list(), list(trash)],
			);
			await expect(run()).rejects.toThrow(/check.+trash/i);
		},
	);
	it('checks a reported project task location before claiming the tasks were added', async () => {
		const { run } = setup('createProject', { ...project, writeProject: true }, [
			list(trash),
			list(created),
			list(
				{ id: 't1', location: { type: 'document', documentId: 'new' } },
				{ id: 't2', location: { type: 'inbox' } },
			),
		]);
		await expect(run()).rejects.toThrow(/tasks.+check.+document/i);
	});
});
