import type { IDataObject, IExecuteSingleFunctions, INodeProperties } from 'n8n-workflow';

import { getFolders } from '../../loadOptions/getFolders';
import { documentKey } from '../../shared/documentFilter';
import { getDestination } from './organization';

type WriteSwitch = 'writeRestore' | 'writeProject';

/** Keep write confirmation local to the operation, including when a user changes actions. */
export function writeDocumentChanges(operation: string, name: WriteSwitch): INodeProperties {
	return {
		displayName: 'Write Changes',
		name,
		type: 'boolean',
		default: false,
		noDataExpression: true,
		description:
			'Whether to save the changes in Craft. Leave off and run this step first to check the document and its destination.',
		displayOptions: {
			show: {
				'@version': [2],
				connectionScope: ['space'],
				resource: ['document'],
				operation: [operation],
			},
		},
	};
}

/** Restrict mutations to a single input, with a fresh folder lookup for previews and saves. */
export async function documentPlan(ctx: IExecuteSingleFunctions, writeSwitch: WriteSwitch) {
	const write = ctx.getNodeParameter(writeSwitch, false) === true;
	if (ctx.getNodeParameter('connectionScope', 'selected') !== 'space')
		throw new Error('Choose All Documents (Space) for this action.');
	if (write && ctx.getExecuteData().data.main?.[0]?.length !== 1)
		throw new Error('Send one document at a time. Check the preview before saving.');
	const target = getDestination(ctx);
	let destination = target.destination === 'templates' ? 'Templates' : 'Unsorted';
	if (target.folderId) {
		const found = (await getFolders.call(ctx)).filter((f) => f.value === target.folderId);
		if (found.length !== 1)
			throw new Error('Choose an available folder from the list, then run the preview again.');
		destination = found[0].name;
	}
	return { target, destination, write };
}

export type ListedDocument = IDataObject & { id: string };
/** Require all IDs before checking whether a title is free or a trashed document is still available. */
export function documentItems(data: IDataObject): ListedDocument[] {
	const rows = data?.items;
	const ids = new Set<string>();
	if (
		!Array.isArray(rows) ||
		data.error ||
		(Array.isArray(data.errors) ? data.errors.length : data.errors) ||
		data.hasMore ||
		data.nextCursor ||
		(data.total != null && data.total !== rows.length) ||
		rows.some((row) => {
			if (typeof row?.id !== 'string' || !row.id.trim() || ids.has(documentKey(row.id)))
				return true;
			ids.add(documentKey(row.id));
			return false;
		})
	)
		throw new Error(
			'Craft did not return a complete document list. Check the Space connection and try again.',
		);
	return rows as ListedDocument[];
}
