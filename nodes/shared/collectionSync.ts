import type { IDataObject, IExecuteSingleFunctions, INodeExecutionData } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { createItemPlanner, isRecord, readRows } from './collectionMatch';
import { getCollectionId, readSchema } from './collectionMethods';
import { MAX_SYNC_ROWS, syncTable } from './collectionTable';
import { craftRequest, writeAdvice } from './craftRequest';
import { incomplete } from './structure';

type Change = ReturnType<ReturnType<typeof createItemPlanner>>;

/** Reject a duplicate match across inputs before sending either batch. */
function compareRows(compare: ReturnType<typeof createItemPlanner>, rows: IDataObject[]) {
	const seen = new Set<string | number>();
	return rows.map((row, i) => {
		let change: Change;
		try {
			change = compare(row);
		} catch (error) {
			throw new Error('Row ' + (i + 1) + '. ' + (error as Error).message);
		}
		if (seen.has(change.matchValue))
			throw new Error(
				'Duplicate match in row ' +
					(i + 1) +
					'. Keep one input row per value in ' +
					change.matchColumn +
					'.',
			);
		seen.add(change.matchValue);
		return change;
	});
}

/** Compare receipts by ID because Craft is free to return batch results in a different order. */
function receiptIds(receipt: IDataObject, count: number): Set<string> {
	const results = readRows(receipt);
	const ids = new Set<string>();
	for (const item of results) {
		if (!isRecord(item) || typeof item.id !== 'string' || !item.id.trim())
			throw new Error('Missing receipt ID');
		ids.add(item.id);
	}
	if (ids.size !== count || results.length !== count) throw new Error('Incomplete receipt');
	return ids;
}

/** Write each group at most once and verify matching keys, changes and IDs with one fresh read. */
async function saveRows(
	ctx: IExecuteSingleFunctions,
	credential: string,
	path: string,
	changes: Change[],
	existing: unknown[],
	verify: () => Promise<Change[]>,
) {
	const updates = changes.filter((c) => c.action === 'update');
	const creates = changes.filter((c) => c.action === 'create');
	const existingIds = new Set(existing.filter(isRecord).map((row) => row.id));
	let newIds = new Set<string>();
	let stage = 'updates';
	try {
		if (updates.length) {
			const itemsToUpdate = updates.flatMap((c) => c.body.itemsToUpdate as IDataObject[]);
			const result = await craftRequest(ctx, credential, path, {
				method: 'PUT',
				body: { itemsToUpdate },
			});
			const ids = receiptIds(result, updates.length);
			if (updates.some((c) => !c.itemId || !ids.has(c.itemId)))
				throw new Error('Unconfirmed update');
		}
		if (creates.length) {
			stage = 'new rows';
			const items = creates.flatMap((c) => c.body.items as IDataObject[]);
			const result = await craftRequest(ctx, credential, path, { method: 'POST', body: { items } });
			newIds = receiptIds(result, creates.length);
			for (const id of newIds) if (existingIds.has(id)) throw new Error('Expected a new ID');
		}
		stage = 'saved values';
		const verified = await verify();
		for (const [i, entry] of verified.entries()) {
			const before = changes[i];
			if (
				entry.action !== 'unchanged' ||
				!entry.itemId ||
				(before.action === 'create' ? !newIds.delete(entry.itemId) : entry.itemId !== before.itemId)
			)
				throw new Error('Result differs from preview');
			before.itemId = entry.itemId;
		}
	} catch (error) {
		throw new NodeOperationError(
			ctx.getNode(),
			'Could not confirm ' +
				stage +
				'. Some rows may already be saved. Check the collection in Craft and run a preview before trying again.' +
				writeAdvice(error),
		);
	}
}

/** One input contains the full proposed list. Unmentioned rows and blank cells are never removed. */
export function createSyncHandler(credential: string) {
	return async function (
		this: IExecuteSingleFunctions,
		items: INodeExecutionData[],
	): Promise<INodeExecutionData[]> {
		const id = getCollectionId(this);
		if (!id || id === '.' || id === '..')
			throw new Error('Select a collection before comparing rows.');
		if (items.length !== 1 || incomplete(items[0].json))
			throw new Error('Craft did not return a collection schema. Check the connection.');
		const schema = readSchema(items[0].json);
		const table = syncTable(schema);
		const source = this.getNodeParameter('rowSource', 'paste');
		if (source === 'columns')
			return [{ ...items[0], json: { ...table.template, preview: true, written: false } }];
		const input = this.getExecuteData().data.main?.[0];
		if (input?.length !== 1)
			throw new NodeOperationError(
				this.getNode(),
				'Send one input item. In Aggregate, collect all item data into one list before this node.',
			);
		const limit = this.getNodeParameter('writeLimit', 10);
		if (typeof limit !== 'number' || !Number.isInteger(limit) || limit < 1 || limit > MAX_SYNC_ROWS)
			throw new Error('Set Write Limit to a whole number between 1 and 50.');
		const rows = table.read(
			source,
			this.getNodeParameter('pastedRows', ''),
			input[0].json,
			this.getNodeParameter('listField', 'data'),
			this.getNodeParameter('decimalSeparator', 'point'),
		);
		const selected = this.getNodeParameter('matchColumn', 'title');
		const path = '/collections/' + encodeURIComponent(id) + '/items';
		/** Exclude nested content from both collection reads. */
		const fetch = async () =>
			readRows(await craftRequest(this, credential, path, { method: 'GET', qs: { maxDepth: 0 } }));
		/** Apply the same key and duplicate rules before and after the write. */
		const compare = (state: unknown[]) =>
			compareRows(createItemPlanner(schema, state, selected), rows);
		const existing = await fetch();
		const changes = compare(existing);
		/** Only creates and updates count towards the write limit. */
		const count = (action: string) => changes.filter((c) => c.action === action).length;
		const summary = {
			create: count('create'),
			update: count('update'),
			unchanged: count('unchanged'),
		};
		const affected = summary.create + summary.update;
		const withinLimit = affected <= limit;
		const write = this.getNodeParameter('writeSync', false) === true;
		if (write && !withinLimit)
			throw new NodeOperationError(
				this.getNode(),
				affected +
					' rows would change. Split the rows or check the preview and increase Write Limit.',
			);
		const written = write && affected > 0;
		if (written)
			await saveRows(this, credential, path, changes, existing, async () => compare(await fetch()));
		const results = changes.map(
			({ action, itemId, matchColumn, matchValue, changes: details }, i) => ({
				row: i + 1,
				action,
				itemId,
				matchColumn,
				matchValue,
				changes: details,
			}),
		);
		return [
			{
				...items[0],
				json: { summary, rows: results, preview: !write, written, writeLimit: limit, withinLimit },
			},
		];
	};
}
