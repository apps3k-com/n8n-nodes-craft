import type { IDataObject, IExecuteSingleFunctions, INodeExecutionData } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

import { buildCollectionItemBody, type CraftCollectionSchema } from './collectionMapping';
import { collectionRequest, fetchSchema, getCollectionId } from './collectionMethods';

/** Only plain object shapes can represent Craft rows, properties and mapper values. */
function isRecord(value: unknown): value is IDataObject {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Extracts a verified match key, preserving case, leading zeros in text, and numeric zero. */
function matchKey(value: unknown, type: string): string | number | undefined {
	if (value == null || value === '') return undefined;
	if (type === 'text' && typeof value === 'string') return value.trim() || undefined;
	if (type === 'number' && typeof value === 'number' && Number.isFinite(value)) return value;
	throw new Error(
		'The match value must be a ' + type + ' value. Check the column and the incoming field.',
	);
}

/** Rejects partial error responses even when Craft also returns items. */
function hasErrors(result: IDataObject): boolean {
	return Boolean(
		result.error || (Array.isArray(result.errors) ? result.errors.length : result.errors),
	);
}

/** Requires a complete list before deciding a value is absent or unique. */
function readRows(items: INodeExecutionData[]): unknown[] {
	const result = items[0]?.json;
	if (
		items.length !== 1 ||
		!Array.isArray(result?.items) ||
		hasErrors(result) ||
		result.hasMore ||
		result.nextCursor ||
		(typeof result.total === 'number' && result.total !== result.items.length)
	) {
		throw new Error(
			'Craft did not return a complete list of items. Check the collection and try again.',
		);
	}
	return result.items;
}

/** Derives the single target and the exact set of changes without making a write request. */
function planChanges(
	schema: CraftCollectionSchema,
	rows: unknown[],
	selected: unknown,
	values: unknown,
) {
	const title = schema.contentPropDetails;
	if (!title?.key || !isRecord(values))
		throw new Error('Choose a collection and fill in its title under Fields.');
	const fields = [
		{ ...title, name: title.name || 'Title', type: 'text' },
		...(schema.properties ?? []),
	];
	const keys = new Map<string, { name: string; type: string }>();
	for (const field of fields) {
		const key = field.key;
		if (
			!key ||
			keys.has(key) ||
			['id', 'properties', '__proto__', 'prototype', 'constructor'].includes(key)
		) {
			throw new Error(
				'The collection has a reserved or duplicate field key. Rename the column in Craft and reload Fields.',
			);
		}
		keys.set(key, field);
	}
	const column =
		selected === 'title' ? fields[0] : fields.slice(1).find((p) => 'field:' + p.key === selected);
	if (!column || !['text', 'number'].includes(column.type))
		throw new Error('Select the title or a text or number column in Match Column.');
	if (typeof values[title.key] !== 'string' || !(values[title.key] as string).trim()) {
		throw new Error('Enter a non-empty title under Fields. Craft needs it when creating an item.');
	}
	const target = matchKey(values[column.key], column.type);
	if (target === undefined)
		throw new Error('Fill in the match column under Fields using a unique value.');
	const ids = new Set<string>();
	let match: { id: string; fields: IDataObject } | undefined;
	for (const row of rows) {
		if (
			!isRecord(row) ||
			typeof row.id !== 'string' ||
			!row.id.trim() ||
			ids.has(row.id) ||
			(row.properties != null && !isRecord(row.properties))
		) {
			throw new Error(
				'Craft returned an invalid item or duplicate ID. Check the collection before running again.',
			);
		}
		ids.add(row.id);
		if (typeof row[title.key] !== 'string')
			throw new Error(
				'A collection item is missing its title field. Refresh the collection fields.',
			);
		const current: IDataObject = { ...row.properties, [title.key]: row[title.key] };
		if (matchKey(current[column.key], column.type) !== target) continue;
		if (match)
			throw new Error(
				'More than one item matches. Select a unique column or resolve duplicate values in Craft.',
			);
		match = { id: row.id, fields: current };
	}
	const mapped: IDataObject = {};
	const changes: IDataObject[] = [];
	for (const [key, input] of Object.entries(values)) {
		if (input == null || (typeof input === 'string' && !input.trim())) continue;
		const field = keys.get(key);
		if (!field || field.type === 'relation') {
			throw new Error(
				'A mapped field is missing or unsupported. Refresh Fields and check the mapping.',
			);
		}
		const value = key === column.key ? target : input;
		const previous = match?.fields[key];
		if (match && (key === column.key || JSON.stringify(previous) === JSON.stringify(value)))
			continue;
		mapped[key] = value;
		changes.push({ column: field.name, previous: previous ?? null, value });
	}
	const action = !match ? 'create' : changes.length ? 'update' : 'unchanged';
	const body = buildCollectionItemBody({
		schema,
		mode: match ? 'update' : 'add',
		mapperValue: match ? { id: match.id, ...mapped } : mapped,
		relations: [],
	});
	return { action, itemId: match?.id, matchColumn: column.name, matchValue: target, changes, body };
}

/** Uses the selected credential for a single optional write after the read-only comparison. */
export function createMatchHandler(credentialName: string) {
	return async function (
		this: IExecuteSingleFunctions,
		items: INodeExecutionData[],
	): Promise<INodeExecutionData[]> {
		const write = this.getNodeParameter('writeChanges', false) === true;
		if (write && this.getExecuteData().data.main?.[0]?.length !== 1) {
			throw new NodeOperationError(
				this.getNode(),
				'Send one item at a time. Use Loop Over Items with Batch Size 1 before writing changes.',
			);
		}
		const id = getCollectionId(this);
		if (!id)
			throw new NodeOperationError(this.getNode(), 'Select a collection before comparing items.');
		const schema = await fetchSchema(this, credentialName, id);
		const fields = this.getNodeParameter('columns', {}) as { value?: IDataObject };
		let plan: ReturnType<typeof planChanges>;
		try {
			plan = planChanges(
				schema,
				readRows(items),
				this.getNodeParameter('matchColumn', 'title'),
				fields.value,
			);
		} catch (error) {
			throw new NodeOperationError(this.getNode(), (error as Error).message);
		}
		const { body, ...result } = plan;
		const written = write && result.action !== 'unchanged';
		if (written) {
			const response = await collectionRequest(
				this,
				credentialName,
				'/collections/' + encodeURIComponent(id) + '/items',
				{ method: result.action === 'create' ? 'POST' : 'PUT', body },
			);
			const saved = response?.items;
			if (
				!Array.isArray(saved) ||
				hasErrors(response) ||
				saved.length !== 1 ||
				!isRecord(saved[0]) ||
				typeof saved[0].id !== 'string' ||
				!saved[0].id.trim() ||
				(result.itemId && result.itemId !== saved[0].id)
			) {
				throw new NodeOperationError(
					this.getNode(),
					'Craft did not confirm the item ID. Check the collection before retrying to avoid duplicate changes.',
				);
			}
			result.itemId = saved[0].id;
		}
		return [{ ...items[0], json: { ...result, preview: !write, written } }];
	};
}
