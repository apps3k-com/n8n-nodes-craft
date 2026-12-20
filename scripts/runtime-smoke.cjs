#!/usr/bin/env node
/** Run the built nodes in an isolated n8n CLI against a loopback contract fixture, never live Craft. */
const { createServer } = require('node:http');
const { mkdtemp, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const contentFixture = require('./content-fixture.cjs');
const structureFixture = require('./structure-fixture.cjs');

/** Ask the OS for an available loopback port. */
async function localPort() {
	const socket = createServer();
	await new Promise((resolve, reject) => {
		socket.once('error', reject);
		socket.listen(0, '127.0.0.1', resolve);
	});
	const port = String(socket.address().port);
	await new Promise((resolve) => socket.close(resolve));
	return port;
}

/** n8n 3 initializes the active credential key on first startup, before CLI import. */
async function initializeFixture(binary, env) {
	const child = spawn(process.execPath, [binary, 'start'], {
		env,
		stdio: ['ignore', 'pipe', 'pipe'],
	});
	let log = '';
	let ready = false;
	const timeout = setTimeout(() => child.kill('SIGKILL'), 90000);
	function receive(data) {
		log += data;
		if (!ready && log.includes('Editor is now accessible')) {
			ready = true;
			child.kill('SIGTERM');
		}
	}
	child.stdout.on('data', receive);
	child.stderr.on('data', receive);
	try {
		const result = await new Promise((resolve, reject) => {
			child.once('error', reject);
			child.once('close', (code, signal) => resolve({ code, signal }));
		});
		await writeFile(path.join(env.N8N_USER_FOLDER, 'initialize.log'), log);
		if (!ready || (result.code !== 0 && result.signal !== 'SIGTERM'))
			throw new Error('Fixture initialization failed. See ' + env.N8N_USER_FOLDER);
	} finally {
		clearTimeout(timeout);
	}
}

(async () => {
	const binary = process.env.N8N_BINARY;
	if (!binary)
		throw new Error(
			'Set N8N_BINARY to the installed n8n/bin/n8n entrypoint and run with its supported Node.js version.',
		);
	const directory = await mkdtemp(path.join(tmpdir(), 'craft-runtime-smoke-'));
	const requests = [];
	const structure = structureFixture();
	const content = contentFixture();
	for (const key of ['scenarios', 'expected', 'replies']) structure[key].push(...content[key]);
	const structureRequests = [];
	let restored = false;
	const syncRows = [{ id: 'mint', title: 'Mint', properties: { count: 1 } }];
	const revision = '2026-03-01T10:12:34.500Z';
	const paragraphs = {
		'resolved-id': {
			id: 'text-a',
			type: 'text',
			markdown: 'First line',
			metadata: { lastModifiedAt: revision },
		},
		'note-id': {
			id: 'text-b',
			type: 'text',
			markdown: 'Second line',
			metadata: { lastModifiedAt: revision },
		},
	};
	const server = createServer(async (req, res) => {
		let raw = '';
		for await (const chunk of req) raw += chunk;
		const url = new URL(req.url, 'http://localhost');
		const body = url.pathname === '/upload' ? raw : raw ? JSON.parse(raw) : undefined;
		// Different n8n HTTP clients can use repeated keys or indexed array notation.
		const query = Object.fromEntries(url.searchParams);
		const ids = [];
		for (const [name, value] of url.searchParams) {
			if (/^documentIds(?:\[\d*\])?$/.test(name)) {
				ids.push(value);
				delete query[name];
			}
		}
		if (ids.length) query.documentIds = ids;
		const request = { method: req.method, path: url.pathname, query, body };
		res.setHeader('Content-Type', 'application/json');
		if (req.headers.authorization !== 'Bearer fixture-only') {
			res.statusCode = 401;
			res.end('{}');
			return;
		}
		if (structureRequests.length < structure.expected.length) {
			const index = structureRequests.push(request) - 1;
			res.end(JSON.stringify(structure.replies[index]));
			return;
		}
		requests.push(request);
		if (
			url.pathname === '/blocks' &&
			req.method === 'GET' &&
			query.fetchMetadata === 'true' &&
			query.maxDepth === '1' &&
			(query.id === 'resolved-id' || query.date === 'tomorrow')
		) {
			const id = query.id || 'note-id';
			res.end(JSON.stringify({ id, type: 'page', content: [paragraphs[id]] }));
		} else if (
			url.pathname === '/blocks' &&
			req.method === 'PUT' &&
			body.blocks?.[0]?.id?.startsWith('text-')
		) {
			const update = body.blocks[0];
			const row = Object.values(paragraphs).find((p) => p.id === update.id);
			if (!row) {
				res.statusCode = 404;
				res.end('{}');
				return;
			}
			row.markdown = update.markdown;
			row.metadata.lastModifiedAt = '2026-03-01T11:00:00.000Z';
			res.end(JSON.stringify({ items: [row] }));
		} else if (
			url.pathname === '/documents' &&
			req.method === 'POST' &&
			body.documents[0].title === 'Project'
		) {
			res.end(JSON.stringify({ items: [{ id: 'project-id', title: 'Project' }] }));
		} else if (url.pathname === '/documents/move' && body.documentIds[0] === 'removed') {
			restored = true;
			res.end(JSON.stringify({ items: [{ id: 'removed', destination: body.destination }] }));
		} else if (url.pathname === '/collections/sync/items') {
			if (req.method === 'PUT') {
				syncRows[0].properties = body.itemsToUpdate[0].properties;
				res.end(JSON.stringify({ items: [syncRows[0]] }));
			} else if (req.method === 'POST') {
				const added = { id: 'sage', ...body.items[0] };
				syncRows.push(added);
				res.end(JSON.stringify({ items: [added] }));
			} else res.end(JSON.stringify({ items: syncRows }));
		} else if (url.pathname.endsWith('/schema'))
			res.end(
				JSON.stringify({
					name: 'Fixture',
					contentPropDetails: { key: 'title', name: 'Title' },
					properties:
						url.pathname.startsWith('/collections/match-') ||
						url.pathname === '/collections/sync/schema'
							? [{ name: 'Count', key: 'count', type: 'number' }]
							: [],
				}),
			);
		else if (url.pathname === '/collections/layouts/views' && req.method === 'GET') {
			res.end(
				JSON.stringify({
					collectionBlockId: 'layouts',
					activeViewId: 'main',
					views: [
						{ id: 'main', name: 'Main', type: 'table', isActive: true },
						{ id: 'next/one', name: 'Catalog', type: 'gallery', isActive: false },
					],
				}),
			);
		} else if (url.pathname.startsWith('/collections/match-')) {
			const id = url.pathname.includes('create') ? 'created-item' : 'matched-item';
			res.end(JSON.stringify({ items: [{ id, title: 'Fixture', properties: { count: 0 } }] }));
		} else if (url.pathname === '/connection')
			res.end(JSON.stringify({ space: { id: 'fixture' } }));
		else if (url.pathname === '/documents' && req.method === 'GET') {
			const items =
				query.location === 'trash'
					? restored
						? []
						: [{ id: 'removed', title: 'Restore me' }]
					: query.location === 'unsorted' && restored
						? [{ id: 'removed', title: 'Restore me' }]
						: [
								{
									id: 'link-token',
									title: 'Same title',
									clickableLink: 'craftdocs://open?spaceId=test&documentId=other',
								},
								{
									id: 'resolved-id',
									title: 'Same title',
									clickableLink: 'craftdocs://open?spaceId=test&documentId=link-token',
								},
							];
			res.end(JSON.stringify({ items }));
		} else if (url.pathname === '/documents/search' || url.pathname === '/collections') {
			res.end(
				JSON.stringify({
					items: [{ documentId: 'drop' }, { documentId: 'keep' }, { documentId: 'drop' }],
				}),
			);
		} else
			res.end(
				JSON.stringify({
					items: [{ id: 'fixture-id', title: 'Fixture', markdown: 'Fixture task' }],
				}),
			);
	});
	await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
	const env = {
		// Never inherit database settings, secret files or the operator's n8n profile.
		PATH: process.env.PATH,
		NODE_PATH: process.env.NODE_PATH,
		HOME: directory,
		DB_TYPE: 'sqlite',
		N8N_LISTEN_ADDRESS: '127.0.0.1',
		N8N_HOST: '127.0.0.1',
		N8N_PORT: await localPort(),
		N8N_TEMPLATES_ENABLED: 'false',
		N8N_PERSONALIZATION_ENABLED: 'false',
		N8N_COMMUNITY_PACKAGES_PREVENT_LOADING: 'true',
		N8N_USER_FOLDER: directory,
		N8N_CUSTOM_EXTENSIONS: path.resolve('dist'),
		N8N_DIAGNOSTICS_ENABLED: 'false',
		N8N_VERSION_NOTIFICATIONS_ENABLED: 'false',
		N8N_RUNNERS_ENABLED: 'false',
		N8N_RUNNERS_BROKER_PORT: await localPort(),
	};
	/** Keep subprocess failures inspectable without printing credential material. */
	async function run(args) {
		const result = await new Promise((resolve, reject) => {
			const child = spawn(process.execPath, [binary, ...args], { env });
			let output = '';
			child.stdout.on('data', (data) => (output += data));
			child.stderr.on('data', (data) => (output += data));
			child.on('error', reject);
			child.on('close', (code) => resolve({ code, output }));
		});
		await writeFile(path.join(directory, args[0].replace(':', '-') + '.log'), result.output);
		if (result.code) throw new Error(`${args[0]} failed (${result.code}); see ${directory}`);
		return result.output;
	}
	const locator = (value) => ({ __rl: true, mode: 'id', value });
	const schedule = {
		repeatMode: 'fixed',
		repeatInterval: 2,
		repeatFrequency: 'weekly',
		repeatWeekdays: ['friday'],
	};
	const scenarios = [
		...structure.scenarios,
		['Folder default', 2, { connectionScope: 'space', resource: 'folder' }],
		[
			'Create document',
			2,
			{
				connectionScope: 'space',
				resource: 'document',
				operation: 'create',
				title: 'Fixture title',
				destinationType: 'folder',
				folderId: locator('folder'),
			},
		],
		[
			'Add task',
			2,
			{
				connectionScope: 'space',
				resource: 'task',
				operation: 'add',
				markdown: 'Fixture task',
				locationType: 'document',
				locationDocumentId: locator('doc'),
			},
		],
		[
			'Get document tasks',
			2,
			{
				connectionScope: 'space',
				resource: 'task',
				operation: 'get',
				taskScope: 'document',
				documentId: locator('doc'),
			},
		],
		[
			'Update task',
			2,
			{
				connectionScope: 'space',
				resource: 'task',
				operation: 'update',
				taskId: locator('task'),
				state: 'done',
			},
		],
		[
			'Update selected item',
			2,
			{
				resource: 'collection',
				operation: 'updateItems',
				collectionId: locator('collection'),
				itemSelectionMode: 'selectItem',
				itemId: locator('item'),
				columns: { mappingMode: 'defineBelow', value: { title: 'Updated' } },
				allowNewSelectOptions: false,
			},
		],
		[
			'Add with default select options',
			2,
			{
				resource: 'collection',
				operation: 'addItems',
				collectionId: locator('collection'),
				columns: { mappingMode: 'defineBelow', value: { title: 'Added' } },
			},
		],
		[
			'Delete collection item by expression',
			2,
			{
				resource: 'collection',
				operation: 'deleteItems',
				collectionId: locator('collection'),
				idsToDelete: '={{ $json.items[0].id }}',
			},
		],
		[
			'Delete daily note block by JSON list',
			2,
			{
				resource: 'block',
				operation: 'delete',
				blockIds: '={{ JSON.stringify([$json.items[0].id]) }}',
			},
			'craftDailyNotes',
		],
		[
			'Add with explicit select opt-in',
			2,
			{
				resource: 'collection',
				operation: 'addItems',
				collectionId: locator('daily'),
				columns: { mappingMode: 'defineBelow', value: { title: 'Daily' } },
				allowNewSelectOptions: '={{ $json.items.length > 0 }}',
			},
			'craftDailyNotes',
		],
		[
			'Legacy collection',
			1,
			{ resource: 'collection', operation: 'getItems', collectionId: 'collection' },
		],
		[
			'Move document',
			2,
			{
				connectionScope: 'space',
				resource: 'document',
				operation: 'move',
				documentId: locator('doc'),
				destinationType: 'templates',
			},
		],
		[
			'Trash document',
			2,
			{
				connectionScope: 'space',
				resource: 'document',
				operation: 'delete',
				documentId: locator('doc'),
			},
		],
		[
			'Delete task',
			2,
			{ connectionScope: 'space', resource: 'task', operation: 'delete', taskId: locator('task') },
		],
		[
			'All tasks',
			2,
			{ connectionScope: 'space', resource: 'task', operation: 'get', taskScope: 'all' },
		],
		[
			'Cancel saved task',
			2,
			{
				resource: 'task',
				operation: 'update',
				tasksToUpdate: { taskValues: [{ id: 'saved', state: 'cancelled' }] },
			},
			'craftDailyNotes',
		],
		[
			'Search with exclusions',
			2,
			{
				connectionScope: 'space',
				resource: 'search',
				operation: 'searchAcrossDocuments',
				include: 'text',
				searchAdditionalOptions: { fetchBlocks: true },
				filterByDocuments: true,
				documentIds: 'drop',
				documentFilterMode: 'exclude',
			},
		],
		[
			'Insert after result',
			2,
			{
				resource: 'block',
				operation: 'insert',
				markdownContent: '={{ $json.items.map(i => i.documentId).join(",") }}',
				positionType: 'after',
				referenceBlockId: 'existing',
				targetDate: 'today',
			},
			'craftDailyNotes',
		],
		[
			'Collections with exclusions',
			2,
			{
				connectionScope: 'space',
				resource: 'collection',
				operation: 'list',
				filterByDocuments: true,
				documentIds: 'drop',
				documentFilterMode: 'exclude',
			},
		],
		[
			'Move before result',
			2,
			{
				connectionScope: 'space',
				resource: 'block',
				operation: 'move',
				blockIds: '={{ $json.items.map(i => i.documentId).join(",") }}',
				position: {
					positionValues: { position: 'before', referenceBlockId: 'existing', pageId: 'stale' },
				},
			},
		],
		[
			'Space inclusion search',
			2,
			{
				connectionScope: 'space',
				resource: 'search',
				operation: 'searchAcrossDocuments',
				include: 'text',
				filterByDocuments: true,
				documentIds: 'a,b',
				documentFilterMode: 'include',
			},
		],
		[
			'Space inclusion collection',
			2,
			{
				connectionScope: 'space',
				resource: 'collection',
				operation: 'list',
				filterByDocuments: true,
				documentIds: 'a',
				documentFilterMode: 'include',
			},
		],
		[
			'Selected exclusion collection',
			2,
			{
				connectionScope: 'selected',
				resource: 'collection',
				operation: 'list',
				filterByDocuments: true,
				documentIds: 'a,b',
				documentFilterMode: 'exclude',
			},
		],
		[
			'Selected inclusion search',
			1,
			{
				resource: 'search',
				operation: 'searchAcrossDocuments',
				include: 'text',
				filterByDocuments: true,
				documentIds: 'a',
				documentFilterMode: 'include',
			},
		],
		...['selected', 'space'].flatMap((connectionScope) => [
			[
				'Find by link ' + connectionScope,
				2,
				{
					connectionScope,
					resource: 'document',
					operation: 'resolveLink',
					documentLink: 'https://docs.craft.do/editor/d/test/link-token',
				},
			],
			[
				'Read resolved document ' + connectionScope,
				2,
				{
					connectionScope,
					resource: 'block',
					operation: 'get',
					blockId: locator('={{ $json.id }}'),
				},
			],
		]),
		[
			'Date range and Trash',
			2,
			{
				connectionScope: 'space',
				resource: 'document',
				operation: 'list',
				location: 'daily_notes',
				hideTrash: true,
				options: { fetchMetadata: true },
				dateFilters: {
					dailyNoteDateGte: 'yesterday',
					dailyNoteDateLte: 'today',
					createdDateGte: '2026-01-01',
				},
			},
		],
		[
			'Document folder and modified date',
			2,
			{
				connectionScope: 'space',
				resource: 'document',
				operation: 'list',
				folderId: locator('work'),
				dateFilters: { lastModifiedDateLte: 'tomorrow' },
			},
		],
		[
			'Create repeating task',
			2,
			{
				connectionScope: 'space',
				resource: 'task',
				operation: 'add',
				markdown: 'Repeating',
				locationType: 'inbox',
				...schedule,
			},
		],
		[
			'Change schedule',
			2,
			{
				connectionScope: 'space',
				resource: 'task',
				operation: 'update',
				taskId: locator('remove'),
				clearDates: ['deadlineDate'],
				repeatMode: 'remove',
			},
		],
		[
			'Daily repetitions',
			2,
			{
				resource: 'task',
				operation: 'add',
				tasksToAdd: {
					taskValues: [
						{ markdown: 'A', locationType: 'inbox', ...schedule },
						{
							markdown: 'B',
							locationType: 'dailyNote',
							locationDate: 'today',
							repeatMode: 'flexible',
							repeatFrequency: 'daily',
							repeatInterval: 3,
							repeatReminder: true,
							repeatTime: '07:05',
						},
					],
				},
			},
			'craftDailyNotes',
		],
		[
			'Daily date cleanup',
			2,
			{
				resource: 'task',
				operation: 'update',
				tasksToUpdate: {
					taskValues: [
						{ id: 'daily', clearDates: ['scheduleDate'], repeatMode: 'remove' },
						{ id: 'untouched', markdown: 'Edited' },
					],
				},
			},
			'craftDailyNotes',
		],
		[
			'Legacy add tasks',
			1,
			{
				resource: 'task',
				operation: 'add',
				tasksToAdd: {
					taskValues: [{ markdown: 'Legacy', locationType: 'inbox', deadlineDate: 'tomorrow' }],
				},
			},
			'craftDailyNotes',
		],
	];
	for (const [name, title, matchColumn, writeChanges, node] of [
		['preview', 'Brand new', 'title', false, 'craftDocuments'],
		['create', 'Brand new', 'title', true, 'craftDailyNotes'],
		['update', 'Renamed', 'field:count', true, 'craftDocuments'],
		['unchanged', 'Fixture', 'field:count', true, 'craftDailyNotes'],
	]) {
		scenarios.push([
			'Match ' + name,
			2,
			{
				resource: 'collection',
				operation: 'upsertItem',
				collectionId: locator('match-' + name),
				matchColumn,
				writeChanges,
				columns: { mappingMode: 'defineBelow', value: { title, count: 0 } },
			},
			node,
		]);
	}
	for (const [operation, fields, node] of [
		['listViews', {}, 'craftDocuments'],
		[
			'createView',
			{
				viewName: 'Board',
				viewType: 'kanban',
				viewGroupColumn: 'title',
				viewSortColumn: 'title',
				viewDescending: true,
			},
			'craftDailyNotes',
		],
		['renameView', { viewId: locator('next/one'), viewName: 'Revised' }, 'craftDocuments'],
		['setActiveView', { viewId: locator('main') }, 'craftDailyNotes'],
		['deleteView', { viewId: locator('next/one'), confirmDeleteView: true }, 'craftDocuments'],
	]) {
		scenarios.push([
			'View ' + operation,
			2,
			{ resource: 'collection', operation, collectionId: locator('layouts'), ...fields },
			node,
		]);
	}
	const project = {
		connectionScope: 'space',
		resource: 'document',
		operation: 'createProject',
		title: 'Project',
		introduction: 'Outline',
		projectTasks: { task: [{ text: 'Prepare', scheduleDate: 'tomorrow' }] },
	};
	const restore = {
		connectionScope: 'space',
		resource: 'document',
		operation: 'restore',
		trashDocumentId: locator('removed'),
	};
	const sync = {
		resource: 'collection',
		operation: 'syncItems',
		collectionId: locator('sync'),
		pastedRows: 'Title\tCount\nMint\t2\nSage\t0',
	};
	scenarios.push(
		['Project preview', 2, project],
		['Project create', 2, { ...project, writeProject: true }],
		['Restore preview', 2, restore],
		['Restore save', 2, { ...restore, writeRestore: true }],
		['Sync headings', 2, { ...sync, rowSource: 'columns' }, 'craftDailyNotes'],
		['Sync preview', 2, sync],
		['Sync save', 2, { ...sync, writeSync: true }, 'craftDailyNotes'],
		['Sync repeat', 2, { ...sync, writeSync: true }],
		[
			'Sync aggregated rows',
			2,
			{
				resource: 'collection',
				operation: 'syncItems',
				collectionId: locator('sync'),
				rowSource: 'input',
				decimalSeparator: 'comma',
				writeSync: true,
				writeLimit: 1,
			},
		],
	);
	for (const [id, p] of Object.entries(paragraphs)) {
		const note = id === 'note-id';
		const node = note ? 'craftDailyNotes' : 'craftDocuments';
		const target = {
			operation: 'editParagraph',
			resource: 'block',
			...(note
				? { paragraphDate: 'tomorrow' }
				: { connectionScope: 'space', paragraphDocument: { ...locator(id), mode: 'list' } }),
			paragraph: { ...locator(JSON.stringify([id, p.id, revision])), mode: 'list' },
			newText: note ? 'New note line' : 'New document line',
		};
		for (const action of ['preview', 'save', 'repeat']) {
			scenarios.push([
				`Paragraph ${node} ${action}`,
				2,
				{ ...target, writeParagraph: action !== 'preview' },
				node,
			]);
		}
	}
	const nodes = [
		{
			id: 'start',
			name: 'Start',
			type: 'n8n-nodes-base.manualTrigger',
			typeVersion: 1,
			position: [0, 0],
			parameters: {},
		},
		...scenarios.map(([name, version, parameters, node = 'craftDocuments'], index) => ({
			id: `node-${index}`,
			name,
			type: `CUSTOM.${node}`,
			typeVersion: version,
			position: [index * 200 + 200, 0],
			parameters,
			credentials: { [`${node}Api`]: { id: `fixture-${node}`, name: node } },
		})),
	];
	// Feed real Aggregate output to the last scenario. The two rows mix text and native numbers.
	const aggregated = nodes.findIndex((node) => node.name === 'Sync aggregated rows');
	const helpers = [
		{
			name: 'Sample rows',
			type: 'n8n-nodes-base.set',
			typeVersion: 3.4,
			parameters: {
				mode: 'raw',
				jsonOutput: JSON.stringify({
					samples: [
						{ Title: 'Mint', Count: '3,5' },
						{ Title: 'Sage', Count: 0 },
					],
				}),
			},
		},
		{
			name: 'Separate rows',
			type: 'n8n-nodes-base.splitOut',
			typeVersion: 1,
			parameters: { fieldToSplitOut: 'samples' },
		},
		{
			name: 'Group rows',
			type: 'n8n-nodes-base.aggregate',
			typeVersion: 1,
			parameters: { aggregate: 'aggregateAllItemData', destinationFieldName: 'data' },
		},
	];
	nodes.splice(
		aggregated,
		0,
		...helpers.map((node, index) => ({ ...node, id: `helper-${index}` })),
	);
	// Exercise n8n's binary helpers with a real text file generated in the same execution.
	for (const node of nodes.slice()) {
		if (node.parameters.operation !== 'upload') continue;
		const title = node.name;
		nodes.splice(
			nodes.indexOf(node),
			0,
			{
				id: node.id + '-text',
				name: title + ' source',
				type: 'n8n-nodes-base.set',
				typeVersion: 3.4,
				parameters: { mode: 'raw', jsonOutput: '{"notes":"Map notes"}' },
			},
			{
				id: node.id + '-file',
				name: title + ' binary',
				type: 'n8n-nodes-base.convertToFile',
				typeVersion: 1.1,
				parameters: {
					operation: 'toText',
					sourceProperty: 'notes',
					binaryPropertyName: 'data',
					options: { fileName: 'map.txt' },
				},
			},
		);
	}
	nodes.forEach((node, index) => {
		node.position = [index * 200, 0];
	});
	const connections = {};
	for (let i = 0; i < nodes.length - 1; i++)
		connections[nodes[i].name] = { main: [[{ node: nodes[i + 1].name, type: 'main', index: 0 }]] };
	const credentials = path.join(directory, 'credentials.json');
	await writeFile(
		credentials,
		JSON.stringify(
			['craftDocuments', 'craftDailyNotes'].map((node) => ({
				id: `fixture-${node}`,
				name: node,
				type: `${node}Api`,
				data: { apiUrl: `http://127.0.0.1:${server.address().port}`, apiKey: 'fixture-only' },
			})),
		),
	);
	const workflowFile = path.join(directory, 'workflow.json');
	await writeFile(
		workflowFile,
		JSON.stringify([
			{
				id: 'craft-runtime-fixture',
				name: 'Craft runtime fixture',
				nodes,
				connections,
				settings: { executionOrder: 'v1' },
				active: false,
			},
		]),
	);
	try {
		await initializeFixture(binary, env);
		await run(['import:credentials', `--input=${credentials}`]);
		await run(['import:workflow', `--input=${workflowFile}`]);
		const output = await run(['execute', '--id=craft-runtime-fixture']);
		assert.deepEqual(structureRequests, structure.expected);
		if (output.includes('Workflow execution failed'))
			throw new Error(`Execution failed; see ${directory}`);
		const find = (method, endpoint) =>
			requests.find((r) => r.method === method && r.path === endpoint);
		for (const name of ['preview', 'create', 'update', 'unchanged']) {
			const endpoint = '/collections/match-' + name + '/items';
			assert.deepEqual(find('GET', endpoint).query, { maxDepth: '0' });
			const writes = requests.filter((r) => r.path === endpoint && r.method !== 'GET');
			if (name === 'create') {
				assert.deepEqual(
					writes.map((r) => [r.method, r.body]),
					[['POST', { items: [{ title: 'Brand new', properties: { count: 0 } }] }]],
				);
			} else if (name === 'update') {
				assert.deepEqual(
					writes.map((r) => [r.method, r.body]),
					[['PUT', { itemsToUpdate: [{ id: 'matched-item', title: 'Renamed', properties: {} }] }]],
				);
			} else assert.equal(writes.length, 0);
		}
		const viewPath = '/collections/layouts/views';
		assert.equal(requests.filter((r) => r.path === viewPath && r.method === 'GET').length, 5);
		assert.deepEqual(find('POST', viewPath).body, {
			view: {
				name: 'Board',
				type: 'kanban',
				groupBy: [{ property: 'title', ascending: true }],
				sortBy: [{ property: 'title', ascending: false }],
			},
		});
		assert.deepEqual(find('PUT', viewPath + '/next%2Fone').body, { view: { name: 'Revised' } });
		assert.deepEqual(find('PUT', '/collections/layouts/active-view').body, { viewId: 'main' });
		assert.ok(find('DELETE', viewPath + '/next%2Fone'));
		assert.ok(find('GET', '/folders'), 'Folder default route');
		assert.deepEqual(find('POST', '/documents').body, {
			documents: [{ title: 'Fixture title' }],
			destination: { folderId: 'folder' },
		});
		assert.deepEqual(find('POST', '/tasks').body, {
			tasks: [{ markdown: 'Fixture task', location: { type: 'document', documentId: 'doc' } }],
		});
		assert.deepEqual(find('GET', '/tasks').query, { scope: 'document', documentId: 'doc' });
		assert.deepEqual(find('PUT', '/tasks').body, {
			tasksToUpdate: [{ id: 'task', taskInfo: { state: 'done' } }],
		});
		assert.deepEqual(find('PUT', '/collections/collection/items').body, {
			itemsToUpdate: [{ id: 'item', title: 'Updated', properties: {} }],
		});
		assert.deepEqual(find('POST', '/collections/collection/items').body, {
			items: [{ title: 'Added', properties: {} }],
		});
		assert.deepEqual(find('POST', '/collections/daily/items').body, {
			items: [{ title: 'Daily', properties: {} }],
			allowNewSelectOptions: true,
		});
		assert.deepEqual(find('DELETE', '/collections/collection/items').body, {
			idsToDelete: ['fixture-id'],
		});
		assert.deepEqual(find('DELETE', '/blocks').body, { blockIds: ['fixture-id'] });
		assert.ok(find('GET', '/collections/collection/items'), 'Legacy collection read');
		assert.deepEqual(find('PUT', '/documents/move').body, {
			documentIds: ['doc'],
			destination: { destination: 'templates' },
		});
		assert.deepEqual(find('DELETE', '/documents').body, { documentIds: ['doc'] });
		assert.deepEqual(find('DELETE', '/tasks').body, { idsToDelete: ['task'] });
		assert.ok(requests.some((r) => r.path === '/tasks' && r.query.scope === 'all'));
		assert.deepEqual(requests.filter((r) => r.path === '/tasks' && r.method === 'PUT')[1].body, {
			tasksToUpdate: [{ id: 'saved', taskInfo: { state: 'canceled' } }],
		});
		assert.deepEqual(find('GET', '/documents/search').query, {
			include: 'text',
			fetchBlocks: 'true',
		});
		assert.deepEqual(find('GET', '/collections').query, {});
		assert.deepEqual(
			requests
				.filter((r) => r.path === '/documents/search')
				.slice(1)
				.map((r) => r.query),
			[
				{ include: 'text', documentIds: ['a', 'b'] },
				{ include: 'text', documentIds: ['a'], documentFilterMode: 'include' },
			],
		);
		assert.deepEqual(
			requests
				.filter((r) => r.path === '/collections')
				.slice(1)
				.map((r) => r.query),
			[{ documentIds: ['a'] }, { documentIds: ['a', 'b'], documentFilterMode: 'exclude' }],
		);
		assert.deepEqual(find('POST', '/blocks').body, {
			blocks: [{ type: 'text', markdown: 'keep' }],
			position: { position: 'after', siblingId: 'existing' },
		});
		assert.deepEqual(find('PUT', '/blocks/move').body, {
			blockIds: ['keep'],
			position: { position: 'before', siblingId: 'existing' },
		});
		const gets = (path) =>
			requests.filter((r) => r.path === path && r.method === 'GET').map((r) => r.query);
		assert.deepEqual(gets('/documents'), [
			{ fetchMetadata: 'true' },
			{ fetchMetadata: 'true' },
			{ location: 'trash' },
			{
				location: 'daily_notes',
				fetchMetadata: 'true',
				dailyNoteDateGte: 'yesterday',
				dailyNoteDateLte: 'today',
				createdDateGte: '2026-01-01',
			},
			{ location: 'trash' },
			{ folderId: 'work', lastModifiedDateLte: 'tomorrow' },
			{},
			{ location: 'trash' },
			{},
			{ location: 'trash' },
			{ location: 'trash', fetchMetadata: 'true' },
			{ location: 'trash', fetchMetadata: 'true' },
			{ location: 'trash' },
			{ location: 'unsorted' },
			{},
			{ location: 'trash' },
			{},
			{ location: 'trash' },
			{},
			{ location: 'trash' },
		]);
		assert.deepEqual(
			gets('/blocks')
				.slice(0, -8)
				.slice(-2)
				.map((q) => q.id),
			['resolved-id', 'resolved-id'],
		);
		assert.deepEqual(gets('/blocks').slice(-8), [
			...Array(4).fill({ id: 'resolved-id', maxDepth: '1', fetchMetadata: 'true' }),
			...Array(4).fill({ date: 'tomorrow', maxDepth: '1', fetchMetadata: 'true' }),
		]);
		assert.deepEqual(
			requests
				.filter(
					(r) =>
						r.path === '/blocks' && r.method === 'PUT' && r.body.blocks[0].id.startsWith('text-'),
				)
				.map((r) => r.body),
			[
				{ blocks: [{ id: 'text-a', markdown: 'New document line' }] },
				{ blocks: [{ id: 'text-b', markdown: 'New note line' }] },
			],
		);
		const repeat = {
			type: 'fixed',
			frequency: 'weekly',
			interval: 2,
			weekly: { days: ['friday'] },
			reminder: { enabled: false },
		};
		const adds = requests
			.filter((r) => r.path === '/tasks' && r.method === 'POST')
			.map((r) => r.body.tasks);
		assert.deepEqual(adds.slice(-4), [
			[{ markdown: 'Repeating', location: { type: 'inbox' }, repeat }],
			[
				{ markdown: 'A', location: { type: 'inbox' }, repeat },
				{
					markdown: 'B',
					location: { type: 'dailyNote', date: 'today' },
					repeat: {
						type: 'flexible',
						frequency: 'daily',
						interval: 3,
						reminder: { enabled: true, dateOffset: 425 },
					},
				},
			],
			[{ markdown: 'Legacy', location: { type: 'inbox' }, taskInfo: { deadlineDate: 'tomorrow' } }],
			[
				{
					markdown: 'Prepare',
					location: { type: 'document', documentId: 'project-id' },
					taskInfo: { scheduleDate: 'tomorrow' },
				},
			],
		]);
		const writes = (path) =>
			requests.filter((r) => r.path === path && r.method !== 'GET').map((r) => r.body);
		assert.deepEqual(
			writes('/documents').filter((r) => r.documents?.[0].title === 'Project'),
			[{ documents: [{ title: 'Project' }], destination: { destination: 'unsorted' } }],
		);
		assert.deepEqual(
			writes('/documents/move').filter((r) => r.documentIds[0] === 'removed'),
			[{ documentIds: ['removed'], destination: { destination: 'unsorted' } }],
		);
		assert.deepEqual(
			writes('/blocks').filter((r) => r.markdown === 'Outline'),
			[{ markdown: 'Outline', position: { position: 'start', pageId: 'project-id' } }],
		);
		assert.deepEqual(gets('/collections/sync/schema'), Array(5).fill({ format: 'schema' }));
		assert.deepEqual(gets('/collections/sync/items'), Array(6).fill({ maxDepth: '0' }));
		assert.deepEqual(writes('/collections/sync/items'), [
			{ itemsToUpdate: [{ id: 'mint', properties: { count: 2 } }] },
			{ items: [{ title: 'Sage', properties: { count: 0 } }] },
			{ itemsToUpdate: [{ id: 'mint', properties: { count: 3.5 } }] },
		]);
		const edits = requests
			.filter((r) => r.path === '/tasks' && r.method === 'PUT')
			.map((r) => r.body.tasksToUpdate);
		assert.deepEqual(edits.slice(-2), [
			[{ id: 'remove', repeat: null, taskInfo: { deadlineDate: null } }],
			[
				{ id: 'daily', repeat: null, taskInfo: { scheduleDate: null } },
				{ id: 'untouched', markdown: 'Edited' },
			],
		]);
		await writeFile(
			path.join(directory, 'requests.json'),
			JSON.stringify([...structureRequests, ...requests], null, 2),
		);
		console.log(`PASS: ${scenarios.length} n8n runtime scenarios; fixture evidence: ${directory}`);
	} finally {
		await new Promise((resolve) => server.close(resolve));
	}
})().catch((error) => {
	console.error(error.message);
	process.exitCode = 1;
});
