import type {
	IDataObject,
	IExecuteSingleFunctions,
	ILoadOptionsFunctions,
	INodeListSearchResult,
} from 'n8n-workflow';
import { craftRequest, writeAdvice } from '../../../shared/craftRequest';
import { incomplete } from '../../../shared/structure';
import { folderSearchResults } from '../../loadOptions/getFolders';
import { documentKey } from '../../shared/documentFilter';
import { resolveLocatorId } from '../document/organization';

const locations = new Set(['daily_notes', 'templates', 'unsorted', 'trash', 'root']);
const invalid =
	'Craft returned an incomplete folder list. Refresh the Space connection and try again.';

export interface Folder {
	id: string;
	name: string;
	path: string;
	parent?: Folder;
	documentCount: number;
	childCount: number;
}
export type FolderTree = Map<string, Folder>;

/** Keep paths for display and IDs for decisions. Exclude all built-in locations. */
export function readFolderTree(data: IDataObject): FolderTree {
	const rows = data?.items;
	if (
		incomplete(data) ||
		!Array.isArray(rows) ||
		(data.total != null && data.total !== rows.length)
	)
		throw new Error(invalid);
	const tree: FolderTree = new Map();
	const seen = new Set<string>();
	const pending: Array<{ raw: IDataObject; parent?: Folder }> = [];
	for (const raw of rows.slice().reverse()) pending.push({ raw });
	while (pending.length) {
		const { raw, parent } = pending.pop()!;
		const { id, name, documentCount, folders } = raw ?? {};
		if (
			typeof id !== 'string' ||
			!id ||
			id.trim() !== id ||
			seen.has(documentKey(id)) ||
			typeof name !== 'string' ||
			!name.trim() ||
			typeof documentCount !== 'number' ||
			!Number.isSafeInteger(documentCount) ||
			documentCount < 0 ||
			!Array.isArray(folders) ||
			incomplete(raw)
		)
			throw new Error(invalid);
		seen.add(documentKey(id));
		if (locations.has(id.toLowerCase())) {
			if (parent || folders.length) throw new Error(invalid);
			continue;
		}
		const folder: Folder = {
			id,
			name,
			documentCount,
			childCount: folders.length,
			parent,
			path: parent ? parent.path + ' / ' + name : name,
		};
		tree.set(documentKey(id), folder);
		for (let i = folders.length - 1; i >= 0; i--) pending.push({ raw: folders[i], parent: folder });
	}
	return tree;
}

/** Never offer a destination in the source subtree. */
export function inSubtree(folder: Folder | undefined, source: Folder): boolean {
	for (let node = folder; node; node = node.parent) if (node === source) return true;
	return false;
}

/** Read the complete current hierarchy, suppressing remote request details in picker errors. */
export async function freshFolders(
	ctx: ILoadOptionsFunctions | IExecuteSingleFunctions,
): Promise<FolderTree> {
	let response: IDataObject;
	try {
		response = await craftRequest(ctx, 'craftDocumentsApi', '/folders', { method: 'GET' });
	} catch (error) {
		throw new Error(
			'Could not read the folders. Check your Space connection.' + writeAdvice(error),
		);
	}
	return readFolderTree(response);
}

/** Show only valid parents for a move, or possible empty targets for deletion. */
export function folderPicker(kind: 'empty' | 'parent') {
	return async function (
		this: ILoadOptionsFunctions,
		filter = '',
		token?: string,
	): Promise<INodeListSearchResult> {
		const tree = await freshFolders(this);
		const source =
			kind === 'parent' && this.getNodeParameter('operation', '') === 'move'
				? tree.get(documentKey(resolveLocatorId(this.getNodeParameter('sourceFolder', ''))))
				: undefined;
		const options = Array.from(tree.values())
			.filter((folder) =>
				kind === 'empty'
					? folder.documentCount === 0 && folder.childCount === 0
					: !source || !inSubtree(folder, source),
			)
			.map((folder) => ({ name: folder.path, value: folder.id, description: 'ID: ' + folder.id }));
		return folderSearchResults(options, filter, token);
	};
}
