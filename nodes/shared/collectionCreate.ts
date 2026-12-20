import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
} from 'n8n-workflow';
import { documentKey } from '../CraftDocuments/shared/documentFilter';
import { craftDate } from './craftDate';
import { craftRequest, writeAdvice } from './craftRequest';
import { activePage, pageContents } from './pageTarget';
import { resolveResourceId } from './resourceLocator';
import { incomplete, nameKey, structureName, writing } from './structure';

export const columnTypes = [
	{ name: 'Checkbox', value: 'boolean' },
	{ name: 'Date', value: 'date' },
	{ name: 'Email', value: 'email' },
	{ name: 'Link to a Craft Block', value: 'blockLink' },
	{ name: 'Multiple Choice', value: 'multiSelect' },
	{ name: 'Number', value: 'number' },
	{ name: 'Phone', value: 'phone' },
	{ name: 'Single Choice', value: 'singleSelect' },
	{ name: 'Text', value: 'text' },
	{ name: 'URL', value: 'url' },
];
interface Column extends IDataObject {
	name: string;
	type: string;
	options?: Array<{ name: string }>;
}
const uncertain =
	'Could not confirm the new collection. Check the page and its columns in Craft before trying again.';

/** Build a list of unique choices without interpreting commas in labels as separators. */
function choices(value: unknown) {
	const names =
		typeof value === 'string'
			? value
					.split(/\r\n?|\n/)
					.map((s) => s.trim())
					.filter(Boolean)
			: [];
	if (!names.length || new Set(names.map(nameKey)).size !== names.length)
		throw new Error('Enter each choice on a separate line and remove any repeated choices.');
	return names.map((name) => ({ name: structureName(name, 'choice name') }));
}

/** Validate all names and types before sending any part of the schema. */
function readColumns(input: unknown, title: string): Column[] {
	const invalid = 'Use Add Column to choose a column name and type.';
	if (
		!input ||
		typeof input !== 'object' ||
		Array.isArray(input) ||
		Object.keys(input).some((k) => k !== 'column')
	)
		throw new Error(invalid);
	const rows = 'column' in input ? input.column : [];
	if (!Array.isArray(rows)) throw new Error(invalid);
	if (rows.length > 20)
		throw new Error('Add up to 20 extra columns. The title column is separate.');
	const seen = new Set([nameKey(title)]);
	return rows.map((row) => {
		const name = structureName(row?.name, 'column name');
		if (seen.has(nameKey(name)))
			throw new Error('Choose a different name for each column, including the title column.');
		seen.add(nameKey(name));
		const type = row.type;
		if (!columnTypes.some((c) => c.value === type)) throw new Error(invalid);
		return type === 'singleSelect' || type === 'multiSelect'
			? { name, type, options: choices(row.choices) }
			: { name, type };
	});
}

/** Accept only top-level placement on one existing document or daily note. */
function plan(ctx: IExecuteSingleFunctions, credential: string) {
	const write = writing(ctx, 'writeCollection');
	const name = structureName(ctx.getNodeParameter('tableName', ''), 'collection name');
	const title = structureName(ctx.getNodeParameter('titleColumn', 'Title'), 'title column name');
	const properties = readColumns(ctx.getNodeParameter('newColumns', {}), title);
	const position = ctx.getNodeParameter('tablePosition', 'end');
	if (position !== 'start' && position !== 'end')
		throw new Error('Choose Start or End for the collection position.');
	const qs: IDataObject = { maxDepth: 1 };
	if (credential === 'craftDailyNotesApi') {
		qs.date = craftDate(ctx.getNodeParameter('collectionDate', 'today'), 'Daily Note Date');
	} else {
		const scope = ctx.getNodeParameter('connectionScope', 'selected');
		if (scope !== 'selected' && scope !== 'space')
			throw new Error('Choose the connection scope and an available document.');
		const id = resolveResourceId(ctx.getNodeParameter('collectionDocument', '')).trim();
		if (!id) throw new Error('Choose the document for the new collection.');
		qs.id = id;
	}
	return { write, position, qs, schema: { name, contentPropDetails: { name: title }, properties } };
}

/** Reject invalid forms and unavailable documents before reading a target page. */
export function prepareCollection(credential: string) {
	return async function (this: IExecuteSingleFunctions, request: IHttpRequestOptions) {
		const { qs } = plan(this, credential);
		request.qs = await activePage(this, credential, qs);
		return request;
	};
}

/** Verify returned names and types, including the order of every selectable option. */
function matchesSchema(raw: IDataObject, schema: ReturnType<typeof plan>['schema']): boolean {
	if (
		incomplete(raw) ||
		raw.name !== schema.name ||
		(raw.contentPropDetails as IDataObject)?.name !== schema.contentPropDetails.name
	)
		return false;
	const properties = raw.properties;
	if (!Array.isArray(properties) || properties.length !== schema.properties.length) return false;
	const titleKey = (raw.contentPropDetails as IDataObject).key;
	if (typeof titleKey !== 'string' || !titleKey.trim()) return false;
	const keys = new Set([titleKey]);
	return schema.properties.every((column, i) => {
		const actual = properties[i];
		if (
			!actual ||
			actual.name !== column.name ||
			actual.type !== column.type ||
			typeof actual.key !== 'string' ||
			!actual.key.trim() ||
			keys.has(actual.key)
		)
			return false;
		keys.add(actual.key);
		return (
			!column.options ||
			(Array.isArray(actual.options) &&
				actual.options.length === column.options.length &&
				column.options.every((choice, j) => actual.options[j]?.name === choice.name))
		);
	});
}

/** Check the receipt and independently read back the schema and the exact position on the same page. */
async function saveCollection(
	ctx: IExecuteSingleFunctions,
	credential: string,
	form: ReturnType<typeof plan>,
	page: ReturnType<typeof pageContents>,
) {
	const { schema, position } = form;
	try {
		const response = await craftRequest(ctx, credential, '/collections', {
			method: 'POST',
			body: { schema, position: { position, pageId: page.id } },
		});
		const id = response?.collectionBlockId;
		if (
			incomplete(response) ||
			typeof id !== 'string' ||
			!id.trim() ||
			response.name !== schema.name ||
			documentKey(id) === documentKey(page.id) ||
			page.content.some((b) => documentKey(b.id) === documentKey(id))
		)
			throw new Error(uncertain);
		const actual = await craftRequest(
			ctx,
			credential,
			'/collections/' + encodeURIComponent(id) + '/schema',
			{ method: 'GET', qs: { format: 'schema' } },
		);
		if (!matchesSchema(actual, schema)) throw new Error(uncertain);
		const qs = { id: page.id, maxDepth: 1 };
		const { content } = pageContents(
			await craftRequest(ctx, credential, '/blocks', { method: 'GET', qs }),
			qs,
		);
		const index = position === 'start' ? 0 : page.content.length;
		const block = content[index];
		if (
			content.length !== page.content.length + 1 ||
			block?.type !== 'collection' ||
			documentKey(block.id) !== documentKey(id) ||
			block.markdown !== schema.name ||
			page.content.some(
				(b, i) => documentKey(b.id) !== documentKey(content[i + (index === 0 ? 1 : 0)].id),
			)
		)
			throw new Error(uncertain);
		return id;
	} catch (error) {
		throw new Error(uncertain + writeAdvice(error));
	}
}

/** Preview without saving by default. Never overwrite an existing table with a matching title. */
export function createCollection(credential: string) {
	return async function (
		this: IExecuteSingleFunctions,
		items: INodeExecutionData[],
	): Promise<INodeExecutionData[]> {
		if (items.length !== 1) throw new Error('Expected one document or daily note from Craft.');
		const form = plan(this, credential);
		const { write, schema, position, qs } = form;
		const page = pageContents(items[0].json, qs);
		for (const block of page.content) {
			if (typeof block.type !== 'string' || !block.type.trim())
				throw new Error('Could not read all blocks on the page. Refresh the page and try again.');
			if (block.type !== 'collection') continue;
			if (typeof block.markdown !== 'string' || !block.markdown.trim())
				throw new Error(
					'Could not read the name of a collection on this page. Check its title in Craft.',
				);
			if (nameKey(block.markdown) === nameKey(schema.name))
				throw new Error(
					'This page already contains a collection with this name. Choose another name or use Sync Items.',
				);
		}
		const id = write ? await saveCollection(this, credential, form, page) : undefined;
		const title = items[0].json.markdown;
		return [
			{
				...items[0],
				json: {
					pageId: page.id,
					...(typeof title === 'string' ? { pageTitle: title } : {}),
					...(qs.date ? { date: qs.date } : {}),
					position,
					name: schema.name,
					titleColumn: schema.contentPropDetails.name,
					columns: schema.properties,
					...(id ? { collectionId: id } : {}),
					preview: !write,
					written: write,
				},
			},
		];
	};
}
