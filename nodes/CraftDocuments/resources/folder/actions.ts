import type { IDataObject, IExecuteSingleFunctions, INodeExecutionData } from 'n8n-workflow';
import { craftRequest, writeAdvice } from '../../../shared/craftRequest';
import { incomplete, nameKey, structureName, writing } from '../../../shared/structure';
import { documentKey } from '../../shared/documentFilter';
import { documentItems } from '../document/guided';
import { resolveLocatorId } from '../document/organization';
import { type Folder, type FolderTree, freshFolders, inSubtree, readFolderTree } from './tree';

const credential = 'craftDocumentsApi';
const emptyOnly = 'Choose an empty folder. Move its documents and subfolders first.';
const recheck = 'The folder changed. Refresh the list and check the new path before saving.';
const uncertain = 'Could not confirm the change. Check the folder in Craft before trying again.';

/** Resolve user folders by ID, never by title or the order in the dropdown. */
function selected(ctx: IExecuteSingleFunctions, tree: FolderTree, key: string): Folder {
	const id = resolveLocatorId(ctx.getNodeParameter(key, ''));
	const target = tree.get(documentKey(id));
	if (!target)
		throw new Error('Choose an available folder from the list. Built-in locations cannot be used.');
	return target;
}

/** Check the exact parent and name after a create or move. */
async function confirmLocation(
	ctx: IExecuteSingleFunctions,
	response: IDataObject,
	name: string,
	path: string,
	parent?: Folder,
	source?: Folder,
) {
	const items = response?.items;
	if (incomplete(response) || !Array.isArray(items) || items.length !== 1)
		throw new Error(uncertain);
	const receipt = items[0];
	const id = receipt?.id;
	if (typeof id !== 'string' || !id.trim()) throw new Error(uncertain);
	if (source) {
		const destination = receipt.destination;
		if (
			documentKey(source.id) !== documentKey(id) ||
			!destination ||
			destination.parentFolderId !== parent?.id ||
			destination.destination !== (parent ? undefined : 'root')
		)
			throw new Error(uncertain);
	} else if (receipt.name !== name || receipt.parentFolderId !== parent?.id)
		throw new Error(uncertain);
	const actual = (await freshFolders(ctx)).get(documentKey(id));
	if (!actual || actual.name !== name || actual.path !== path || actual.parent?.id !== parent?.id)
		throw new Error(uncertain);
	return actual.id;
}

/** Plan a root-level or nested folder, protecting siblings from ambiguous names. */
async function place(
	ctx: IExecuteSingleFunctions,
	tree: FolderTree,
	source?: Folder,
): Promise<IDataObject> {
	const write = writing(ctx, source ? 'writeFolderMove' : 'writeFolderCreate');
	const name = source?.name ?? structureName(ctx.getNodeParameter('folderName', ''), 'folder name');
	const level = ctx.getNodeParameter('folderLevel', 'root');
	if (level !== 'root' && level !== 'inside')
		throw new Error('Choose Top Level or Inside a Folder.');
	const parent = level === 'inside' ? selected(ctx, tree, 'parentFolder') : undefined;
	if (source && inSubtree(parent, source))
		throw new Error(
			'A folder cannot move into itself or one of its subfolders. Choose another destination.',
		);
	for (const existing of tree.values()) {
		if (
			existing !== source &&
			existing.parent === parent &&
			nameKey(existing.name) === nameKey(name)
		)
			throw new Error(
				'A folder with this name already exists here. Choose a different name or destination.',
			);
	}
	const path = parent ? parent.path + ' / ' + name : name;
	const unchanged = !!source && source.parent === parent;
	let id = source?.id;
	if (write && !unchanged) {
		const destination = parent ? { parentFolderId: parent.id } : { destination: 'root' };
		try {
			const response = source
				? await craftRequest(ctx, credential, '/folders/move', {
						method: 'PUT',
						body: { folderIds: [source.id], destination },
					})
				: await craftRequest(ctx, credential, '/folders', {
						method: 'POST',
						body: { folders: [{ name, ...(parent ? { parentFolderId: parent.id } : {}) }] },
					});
			id = await confirmLocation(ctx, response, name, path, parent, source);
			if (!source && tree.has(documentKey(id))) throw new Error(uncertain);
		} catch (error) {
			throw new Error(uncertain + writeAdvice(error));
		}
	}
	return {
		action: source ? 'move' : 'create',
		name,
		path,
		...(id ? { id } : {}),
		...(source
			? {
					sourcePath: source.path,
					documentCount: source.documentCount,
					subfolderCount: source.childCount,
				}
			: {}),
		unchanged,
		preview: !write,
		written: write && !unchanged,
	};
}

/** Require a unique path and a leaf with a known zero count, again just before deletion. */
function checkEmpty(tree: FolderTree, folder: Folder) {
	if (folder.childCount !== 0 || folder.documentCount !== 0) throw new Error(emptyOnly);
	if (
		Array.from(tree.values()).some((f) => f !== folder && nameKey(f.path) === nameKey(folder.path))
	)
		throw new Error('More than one folder has this path. Rename one in Craft before deleting.');
}

/** Match a typed path and independently check documents and children before sending a single ID. */
async function removeEmpty(
	ctx: IExecuteSingleFunctions,
	tree: FolderTree,
	source: Folder,
): Promise<IDataObject> {
	const write = writing(ctx, 'writeFolderDelete');
	checkEmpty(tree, source);
	if (write) {
		if (ctx.getNodeParameter('confirmFolderPath', '') !== source.path)
			throw new Error(
				'Type the exact folder path from the preview, including spaces around each slash.',
			);
		let contents: IDataObject;
		try {
			contents = await craftRequest(ctx, credential, '/documents', {
				method: 'GET',
				qs: { folderId: source.id },
			});
		} catch (error) {
			throw new Error(
				'Could not check the folder contents. No folder was deleted.' + writeAdvice(error),
			);
		}
		if (documentItems(contents).length) throw new Error(emptyOnly);
		const fresh = await freshFolders(ctx);
		const key = documentKey(source.id);
		const current = fresh.get(key);
		if (!current || current.path !== source.path || current.parent?.id !== source.parent?.id)
			throw new Error(recheck);
		checkEmpty(fresh, current);
		try {
			const result = await craftRequest(ctx, credential, '/folders', {
				method: 'DELETE',
				body: { folderIds: [source.id] },
			});
			if (
				incomplete(result) ||
				!Array.isArray(result.items) ||
				result.items.length !== 1 ||
				result.items[0] !== source.id
			)
				throw new Error(uncertain);
			// A truncated tree could make the target look absent. Check the other IDs too.
			const after = await freshFolders(ctx);
			if (after.has(key) || Array.from(fresh.keys()).some((id) => id !== key && !after.has(id)))
				throw new Error(uncertain);
		} catch (error) {
			throw new Error(uncertain + writeAdvice(error));
		}
	}
	return {
		action: 'deleteEmpty',
		id: source.id,
		name: source.name,
		path: source.path,
		documentCount: 0,
		subfolderCount: 0,
		preview: !write,
		written: write,
	};
}

/** Every action starts with a fresh read of the Space hierarchy, including saved selections. */
export function folderAction(action: 'create' | 'move' | 'deleteEmpty') {
	return async function (
		this: IExecuteSingleFunctions,
		items: INodeExecutionData[],
	): Promise<INodeExecutionData[]> {
		if (this.getNodeParameter('connectionScope', 'selected') !== 'space')
			throw new Error('Choose All Documents (Space) for this action.');
		if (items.length !== 1) throw new Error('Expected one folder list from Craft.');
		const tree = readFolderTree(items[0].json);
		const result =
			action === 'deleteEmpty'
				? await removeEmpty(this, tree, selected(this, tree, 'sourceFolder'))
				: await place(
						this,
						tree,
						action === 'move' ? selected(this, tree, 'sourceFolder') : undefined,
					);
		return [{ ...items[0], json: result }];
	};
}
