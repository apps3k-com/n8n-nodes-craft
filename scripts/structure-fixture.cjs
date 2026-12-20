/** Ordered responses for the structural steps at the start of the loopback workflow. */
module.exports = function structureFixture() {
	const scenarios = [];
	const expected = [];
	const replies = [];
	function call(method, path, args, reply) {
		expected.push({
			method,
			path,
			query: method === 'GET' ? args : {},
			body: method === 'GET' ? undefined : args,
		});
		replies.push(reply);
	}
	const locator = (value) => ({ __rl: true, mode: 'list', value });
	const child = { id: 'child', name: 'Seeds', documentCount: 0, folders: [] };
	const root = { id: 'parent', name: 'Garden', documentCount: 0, folders: [] };
	const empty = { items: [root] };
	const nested = { items: [{ ...root, folders: [child] }] };
	const moved = { items: [root, child] };
	const read = (tree) => call('GET', '/folders', {}, tree);
	const sourceFolder = locator(child.id);
	function folder(name, operation, options, tree) {
		scenarios.push([
			name,
			2,
			{ connectionScope: 'space', resource: 'folder', operation, ...options },
		]);
		read(tree);
	}
	const create = { folderName: 'Seeds', folderLevel: 'inside', parentFolder: locator(root.id) };
	folder('Preview child folder', 'create', create, empty);
	folder('Make child folder', 'create', { ...create, writeFolderCreate: true }, empty);
	const payload = { name: 'Seeds', parentFolderId: root.id };
	call('POST', '/folders', { folders: [payload] }, { items: [{ ...payload, id: child.id }] });
	read(nested);
	folder('Preview root move', 'move', { sourceFolder }, nested);
	folder('Move to top level', 'move', { sourceFolder, writeFolderMove: true }, nested);
	const destination = { destination: 'root' };
	call(
		'PUT',
		'/folders/move',
		{ folderIds: [child.id], destination },
		{ items: [{ id: child.id, destination }] },
	);
	read(moved);
	folder('Repeat unchanged move', 'move', { sourceFolder, writeFolderMove: true }, moved);
	folder('Preview empty folder removal', 'deleteEmpty', { sourceFolder }, moved);
	folder(
		'Remove empty folder',
		'deleteEmpty',
		{ sourceFolder, confirmFolderPath: 'Seeds', writeFolderDelete: true },
		moved,
	);
	call('GET', '/documents', { folderId: child.id }, { items: [] });
	read(moved);
	call('DELETE', '/folders', { folderIds: [child.id] }, { items: [child.id] });
	read(empty);
	for (const daily of [false, true]) {
		const type = daily ? 'craftDailyNotes' : 'craftDocuments';
		const pageId = daily ? 'note-id' : 'doc-id';
		const collectionBlockId = pageId + '-collection';
		const before = {
			id: pageId,
			type: 'page',
			content: [{ type: 'text', id: 'intro', markdown: 'Intro' }],
		};
		const title = 'Herbs';
		const selection = daily ? 'singleSelect' : 'multiSelect';
		const parameters = {
			resource: 'collection',
			operation: 'createCollection',
			tableName: title,
			titleColumn: 'Plant',
			tablePosition: daily ? 'start' : 'end',
			newColumns: {
				column: [
					{ name: 'Pots', type: 'number' },
					{ name: 'Season', type: selection, choices: 'Spring\nSummer' },
					{ name: 'Available', type: 'boolean' },
				],
			},
			...(daily
				? { collectionDate: 'yesterday' }
				: { connectionScope: 'space', collectionDocument: locator(pageId) }),
		};
		for (const writeCollection of [false, true]) {
			scenarios.push([
				(writeCollection ? 'Create' : 'Preview') + ' collection ' + type,
				2,
				{ ...parameters, writeCollection },
				type,
			]);
			if (!daily) {
				call('GET', '/documents', {}, { items: [{ id: pageId, title: 'Garden' }] });
				call('GET', '/documents', { location: 'trash' }, { items: [] });
			}
			call(
				'GET',
				'/blocks',
				{ maxDepth: '1', ...(daily ? { date: 'yesterday' } : { id: pageId }) },
				before,
			);
		}
		const properties = [
			{ name: 'Pots', type: 'number' },
			{ name: 'Season', type: selection, options: [{ name: 'Spring' }, { name: 'Summer' }] },
			{ name: 'Available', type: 'boolean' },
		];
		const schema = { name: title, contentPropDetails: { name: 'Plant' }, properties };
		const stored = {
			...schema,
			contentPropDetails: { name: 'Plant', key: 'title' },
			properties: properties.map((p) => ({ ...p, key: p.name.toLowerCase() })),
		};
		call(
			'POST',
			'/collections',
			{ schema, position: { position: parameters.tablePosition, pageId } },
			{ name: title, collectionBlockId, schema: stored },
		);
		call('GET', '/collections/' + collectionBlockId + '/schema', { format: 'schema' }, stored);
		const added = { type: 'collection', id: collectionBlockId, markdown: title };
		call(
			'GET',
			'/blocks',
			{ id: pageId, maxDepth: '1' },
			{ ...before, content: daily ? [added, ...before.content] : [...before.content, added] },
		);
		const season = daily ? 'Summer' : ['Summer', 'Spring'];
		const entry = { title: 'Mint', properties: { season, available: false } };
		const saved = {
			items: [
				{
					id: 'row',
					title: 'Mint',
					properties: { season: daily ? 'Summer' : ['Spring', 'Summer'], available: false },
				},
			],
		};
		const endpoint = '/collections/' + collectionBlockId;
		for (const stage of ['preview', 'save', 'repeat']) {
			scenarios.push([
				stage + ' new table rows ' + type,
				2,
				{
					...(daily ? {} : { connectionScope: 'space' }),
					resource: 'collection',
					operation: 'syncItems',
					collectionId: locator(collectionBlockId),
					rowSource: 'paste',
					pastedRows:
						'Plant\tSeason\tAvailable\nMint\t' + (daily ? 'Summer' : '"Summer\nSpring"') + '\tNo',
					writeSync: stage !== 'preview',
				},
				type,
			]);
			call('GET', endpoint + '/schema', { format: 'schema' }, stored);
			call(
				'GET',
				endpoint + '/items',
				{ maxDepth: '0' },
				stage === 'repeat' ? saved : { items: [] },
			);
			if (stage === 'save') {
				call('POST', endpoint + '/items', { items: [entry] }, saved);
				call('GET', endpoint + '/items', { maxDepth: '0' }, saved);
			}
		}
	}
	return { scenarios, expected, replies };
};
