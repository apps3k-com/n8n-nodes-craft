import type { IDataObject, IExecuteSingleFunctions, INodeExecutionData } from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';

import { buildCollectionItemBody, type CraftCollectionSchema } from './collectionMapping';
import { craftRequest } from './craftRequest';
import { fetchSchema, getCollectionId } from './collectionMethods';
import { incomplete } from './structure';

/** Only plain object shapes can represent Craft rows, properties and mapper values. */
export function isRecord(value: unknown): value is IDataObject {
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

/** Requires a complete list before deciding a value is absent or unique. */
export function readRows(result: IDataObject): unknown[] {
	if (
		!Array.isArray(result?.items) ||
		incomplete(result) ||
		(result.total != null && result.total !== result.items.length)
	) {
		throw new Error(
			'Craft did not return a complete list of items. Check the collection and try again.',
		);
	}
	return result.items;
}

/** Resolve keys once and reject ambiguous or unsafe field definitions before mapping any input. */
export function collectionFields(schema: CraftCollectionSchema) {
	const title = schema.contentPropDetails;
	if (!title?.key) throw new Error('Choose a collection and fill in its title under Fields.');
	const fields = [
		{ ...title, name: title.name || 'Title', type: 'text' },
		...(schema.properties ?? []),
	];
	const keys = new Map<string, (typeof fields)[number]>();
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
	return { title, fields, keys };
}

/** Craft may return multiple choices in schema order even when entered in a different order. */
function sameValue(type: string, previous: unknown, next: unknown): boolean {
	if (type === 'multiSelect' && Array.isArray(previous) && Array.isArray(next)) {
		if (previous.length !== next.length) return false;
		const remaining = new Set(previous);
		return next.every((choice) => typeof choice === 'string' && remaining.delete(choice));
	}
	return JSON.stringify(previous) === JSON.stringify(next);
}

/** Index the collection once for all input rows. A null value marks a duplicate key. */
export function createItemPlanner(
	schema: CraftCollectionSchema,
	rows: unknown[],
	selected: unknown,
) {
	const { title, fields, keys } = collectionFields(schema);
	const column =
		selected === 'title' ? fields[0] : fields.slice(1).find((p) => 'field:' + p.key === selected);
	if (!column || !['text', 'number'].includes(column.type))
		throw new Error('Select the title or a text or number column in Match Column.');
	const ids = new Set<string>();
	const index = new Map<string | number, { id: string; fields: IDataObject } | null>();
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
		const key = matchKey(current[column.key], column.type);
		if (key !== undefined) index.set(key, index.has(key) ? null : { id: row.id, fields: current });
	}
	return function planChanges(values: unknown) {
		if (!isRecord(values))
			throw new Error('Choose a collection and fill in its title under Fields.');
		if (typeof values[title.key] !== 'string' || !(values[title.key] as string).trim()) {
			throw new Error(
				'Enter a non-empty title under Fields. Craft needs it when creating an item.',
			);
		}
		const target = matchKey(values[column.key], column.type);
		if (target === undefined)
			throw new Error('Fill in the match column under Fields using a unique value.');
		const match = index.get(target);
		if (match === null)
			throw new Error(
				'More than one item matches. Select a unique column or resolve duplicate values in Craft.',
			);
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
			if (match && (key === column.key || sameValue(field.type, previous, value))) continue;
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
		return {
			action,
			itemId: match?.id,
			matchColumn: column.name,
			matchValue: target,
			changes,
			body,
		};
	};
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
		let plan: ReturnType<ReturnType<typeof createItemPlanner>>;
		try {
			if (items.length !== 1) throw new Error('Expected one complete list of items from Craft.');
			const compare = createItemPlanner(
				schema,
				readRows(items[0].json),
				this.getNodeParameter('matchColumn', 'title'),
			);
			plan = compare(fields.value);
		} catch (error) {
			throw new NodeOperationError(this.getNode(), (error as Error).message);
		}
		const { body, ...result } = plan;
		const written = write && result.action !== 'unchanged';
		if (written) {
			const response = await craftRequest(
				this,
				credentialName,
				'/collections/' + encodeURIComponent(id) + '/items',
				{ method: result.action === 'create' ? 'POST' : 'PUT', body },
			);
			const saved = response?.items;
			if (
				!Array.isArray(saved) ||
				incomplete(response) ||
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
