// Run against a full n8n installation. See docs/VALIDATION.md for the isolated check.
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { createRequire } = require('node:module');
const { resolve } = require('node:path');
const manifest = resolve(process.env.N8N_DIR ?? '/usr/local/lib/node_modules/n8n', 'package.json');
if (!existsSync(manifest))
	throw new Error('Set N8N_DIR to the n8n package directory. See docs/VALIDATION.md.');
const fromN8n = createRequire(manifest);
const { PackageDirectoryLoader } = fromN8n('n8n-core');
const { LoadNodesAndCredentials } = fromN8n('./dist/load-nodes-and-credentials');
const { createGetWorkflowNodeTypesTool } = fromN8n(
	'./dist/modules/mcp/tools/workflow-builder/get-workflow-node-types.tool',
);
const { NodeCatalogService } = fromN8n('./dist/node-catalog/node-catalog.service');

/** Load the built package through n8n, including the two automatically generated tool nodes. */
async function loadTool(packageDir) {
	const logger = { debug() {}, warn() {} };
	const modules = { isActive: () => true, settings: new Map() };
	const services = new LoadNodesAndCredentials(
		logger,
		{},
		{},
		{ nodes: { exclude: [], include: [] } },
		modules,
		{ getHookForTriggerType: () => [] },
	);
	await services.runDirectoryLoader(PackageDirectoryLoader, packageDir);
	const catalog = new NodeCatalogService(services, logger, modules);
	await catalog.initialize();
	return createGetWorkflowNodeTypesTool(
		{ id: 'local' },
		catalog,
		{ track() {} },
		{ isAvailable: async () => ({ available: false }) },
	);
}

/** Run the MCP handler locally without an account, credentials, telemetry or network access. */
async function getTypes(tool, request) {
	const { content, structuredContent } = await tool.handler({ nodeIds: [request] });
	assert.equal(content[0].text, structuredContent.definitions);
	return structuredContent.definitions;
}

/** Compare generated TypeScript with the released operation names, independent of selector order. */
function expectedActions(documents, version) {
	const actions = {
		block: ['delete', 'get', 'insert', 'move', 'searchInDocument', 'update', 'upload'],
		collection: ['addItems', 'deleteItems', 'getItems', 'getSchema', 'list', 'updateItems'],
		file: ['upload'],
		search: [documents ? 'searchAcrossDocuments' : 'searchAcrossNotes'],
	};
	if (documents) actions.document = ['list'];
	if (!documents || version === 2) actions.task = ['get', 'add', 'update', 'delete'];
	if (version === 2) {
		actions.connection = ['getInfo'];
		actions.block.push(
			'editParagraph',
			'addContent',
			'addComment',
			'moveParagraph',
			'deleteParagraph',
		);
		actions.collection.push(
			'createCollection',
			'upsertItem',
			'createView',
			'deleteView',
			'listViews',
			'renameView',
			'setActiveView',
			'syncItems',
		);
		if (documents) {
			actions.document.push('resolveLink', 'create', 'createProject', 'delete', 'move', 'restore');
			actions.folder = ['list', 'create', 'move', 'deleteEmpty'];
		}
	}
	return Object.entries(actions)
		.flatMap(([resource, operations]) => operations.map((operation) => resource + '.' + operation))
		.sort();
}

/** Restrict checks to a single operation so a field in another action cannot mask a gap. */
function fieldsFor(content, resource, operation) {
	const definition = content
		.split('export type ')
		.find(
			(part) =>
				part.includes("resource: '" + resource + "';") &&
				part.includes("operation: '" + operation + "';"),
		);
	assert.ok(definition, resource + '.' + operation);
	return definition;
}

/** Check what get_node_types actually returns, including fields that exist in both versions. */
async function checkType(tool, name, version) {
	const nodeId = 'n8n-nodes-craft-apps3k.' + name;
	const documents = name.startsWith('craftDocuments');
	const content = await getTypes(tool, { nodeId, version: String(version) });
	const actions = [...content.matchAll(/resource: '([^']+)';\s*operation: '([^']+)';/g)].map(
		([, resource, operation]) => resource + '.' + operation,
	);
	assert.deepEqual(actions.sort(), expectedActions(documents, version), name + ' v' + version);
	assert.ok(content.includes("type: '" + nodeId + "';"));
	assert.ok(content.includes('version: ' + version + ';'));
	assert.equal(content.includes('toolDescription?:'), name.endsWith('Tool'));
	assert.equal(content.includes('connectionScope?:'), documents && version === 2);
	const getItems = fieldsFor(content, 'collection', 'getItems');
	if (version === 1) {
		assert.match(getItems, /collectionId: string/);
		assert.doesNotMatch(
			content,
			/repeatMode\?|writeSync\?|writeCollection\?|writeFolder|writeContent\?|beforeText|anchorText|nearText/,
		);
	} else {
		assert.match(getItems, /collectionId\?: \{ __rl: true; mode: 'list' \| 'id'; value: string/);
		assert.match(fieldsFor(content, 'collection', 'syncItems'), /writeSync\?: boolean/);
		const create = fieldsFor(content, 'collection', 'createCollection');
		assert.match(create, /writeCollection\?: boolean/);
		assert.match(create, /newColumns\?:/);
		assert.match(create, /column\?: Array<\{/);
		assert.match(create, /type\?: [^\n]+'multiSelect'[^\n]+'singleSelect'/);
		assert.match(create, /choices\?: string/);
		assert.match(create, /titleColumn\?: string/);
		assert.match(create, documents ? /collectionDocument\?:/ : /collectionDate\??:/);
		assert.match(fieldsFor(content, 'block', 'editParagraph'), /writeParagraph\?: boolean/);
		const add = fieldsFor(content, 'block', 'addContent');
		assert.match(add, /contentLines\?:/);
		assert.match(add, /line\?: Array<\{/);
		assert.match(add, /kind\?: [^\n]+'code'[^\n]+'paragraph'/);
		assert.match(add, /writeContent\?: boolean/);
		for (const action of ['addContent', 'moveParagraph', 'addComment']) {
			const section = fieldsFor(content, 'block', action);
			assert.match(section, /anchorText\?: \{ __rl: true; mode: 'list';/);
			assert.match(section, documents ? /paragraphDocument\??:/ : /paragraphDate\??:/);
		}
		assert.match(fieldsFor(content, 'block', 'moveParagraph'), /writeMoveParagraph\?: boolean/);
		assert.match(fieldsFor(content, 'block', 'addComment'), /writeComment\?: boolean/);
		const remove = fieldsFor(content, 'block', 'deleteParagraph');
		assert.match(remove, /confirmParagraph\?: string/);
		assert.match(remove, /writeDeleteParagraph\?: boolean/);
		for (const [resource, op] of [
			['file', 'upload'],
			['block', 'upload'],
			['block', 'insert'],
		]) {
			const place = fieldsFor(content, resource, op);
			assert.match(place, /'beforeText' \| 'afterText'/);
			assert.match(place, /nearText\?: \{ __rl: true/);
			assert.match(place, documents ? /nearDocument\??:/ : /nearDate\??:/);
		}
		if (documents) {
			assert.match(fieldsFor(content, 'document', 'createProject'), /writeProject\?: boolean/);
			assert.match(fieldsFor(content, 'folder', 'create'), /writeFolderCreate\?: boolean/);
			assert.match(fieldsFor(content, 'folder', 'move'), /writeFolderMove\?: boolean/);
			assert.match(fieldsFor(content, 'folder', 'move'), /parentFolder\?: \{ __rl: true/);
			assert.match(fieldsFor(content, 'folder', 'deleteEmpty'), /confirmFolderPath\?: string/);
			assert.match(fieldsFor(content, 'folder', 'deleteEmpty'), /writeFolderDelete\?: boolean/);
			assert.match(fieldsFor(content, 'document', 'restore'), /writeRestore\?: boolean/);
			assert.match(fieldsFor(content, 'block', 'get'), /blockId\?: \{ __rl: true/);
		} else {
			assert.match(fieldsFor(content, 'task', 'update'), /repeatMode\?:/);
		}
		assert.equal(await getTypes(tool, { nodeId }), content);
	}
	console.log(name, 'v' + version, actions.length, 'actions OK');
}

async function main() {
	const tool = await loadTool(
		process.argv[2] ? resolve(process.argv[2]) : resolve(__dirname, '..'),
	);
	for (const name of [
		'craftDocuments',
		'craftDailyNotes',
		'craftDocumentsTool',
		'craftDailyNotesTool',
	]) {
		for (const version of [2, 1]) await checkType(tool, name, version);
	}
}

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
