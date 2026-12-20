import type { IDataObject } from 'n8n-workflow';
import type { CraftCollectionSchema, CraftSchemaProperty } from './collectionMapping';
import { collectionFields, isRecord } from './collectionMatch';

export const MAX_SYNC_ROWS = 50;
const MAX_CHARACTERS = 100_000;
type Cells = Array<[string, unknown]>;
const sizeError =
	'Use up to 50 data rows and 100,000 characters at a time. Split larger lists before this step.';

/** Read tab-separated spreadsheet cells, including doubled quotes and newlines inside quotes. */
function spreadsheet(value: unknown): Cells[] {
	if (typeof value !== 'string' || !value.trim())
		throw new Error('Paste a heading row and at least one data row from your spreadsheet.');
	if (value.length > MAX_CHARACTERS) throw new Error(sizeError);
	const text = value.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
	const rows: string[][] = [];
	let row: string[] = [],
		cell = '',
		quoted = false,
		closed = false;
	for (let i = 0; i <= text.length; i++) {
		const char = text[i] ?? '\n';
		if (quoted) {
			if (char !== '"') cell += char;
			else if (text[i + 1] === '"') {
				cell += '"';
				i++;
			} else {
				quoted = false;
				closed = true;
			}
		} else if (char === '\t' || char === '\n') {
			row.push(cell);
			cell = '';
			closed = false;
			if (char === '\n') {
				if (row.some((x) => x.trim())) rows.push(row);
				if (rows.length > MAX_SYNC_ROWS + 1) throw new Error(sizeError);
				row = [];
			}
		} else if (closed)
			throw new Error('Unexpected text after a closing quote. Copy the cells again.');
		else if (!cell && char === '"') quoted = true;
		else cell += char;
	}
	if (quoted) throw new Error('A quoted cell is incomplete. Copy the whole range again.');
	const [headings, ...data] = rows;
	if (!data.length) throw new Error('Include a heading row and at least one data row.');
	return data.map((cells, i) => {
		if (cells.length !== headings.length)
			throw new Error(
				'Row ' +
					(i + 1) +
					' has the wrong number of cells. Copy all columns, including empty cells.',
			);
		return cells.map((v, j) => [headings[j], v]);
	});
}

/** Read one list from a previous step while keeping numbers, checkboxes and choice lists intact. */
function inputRows(input: IDataObject, field: unknown): Cells[] {
	const value =
		typeof field === 'string' && Object.prototype.hasOwnProperty.call(input, field.trim())
			? input[field.trim()]
			: undefined;
	if (!Array.isArray(value) || !value.length)
		throw new Error(
			'Choose a List Field containing rows. In Aggregate, collect all item data into one list.',
		);
	if (value.length > MAX_SYNC_ROWS) throw new Error(sizeError);
	let length = 0;
	return value.map((row, i) => {
		if (!isRecord(row)) throw new Error('Row ' + (i + 1) + ' must contain named fields.');
		const cells = Object.entries(row);
		for (const [key, v] of cells) {
			length += key.length + (typeof v === 'string' ? v.length : 0);
			if (length > MAX_CHARACTERS) throw new Error(sizeError);
			if (Array.isArray(v)) {
				for (const entry of v) {
					length += 1 + (typeof entry === 'string' ? entry.length : 0);
					if (length > MAX_CHARACTERS) throw new Error(sizeError);
				}
			}
		}
		return cells;
	});
}

/** Match visible headings without changing the case of cell values. */
function heading(text: string) {
	return text.trim().normalize('NFC').toLowerCase();
}

/** Selection fields use the options already defined in Craft. */
function choices(field: CraftSchemaProperty) {
	if (field.options != null && !Array.isArray(field.options))
		throw new Error(
			'Craft returned invalid options for ' + field.name + '. Refresh the collection.',
		);
	return field.options?.map((o) => (typeof o === 'string' ? o : o?.name)).filter(Boolean) ?? [];
}

/** Compare decimal strings without rounding extra digits or expanding unbounded exponents. */
function decimal(text: string, comma: boolean): number | undefined {
	if (comma ? !/^-?\d+(?:,\d+)?$/.test(text) : !/^-?\d+(?:\.\d+)?$/.test(text)) return;
	const normalized = text.replace(',', '.');
	const parsed = Number(normalized);
	if (Math.abs(parsed) > Number.MAX_SAFE_INTEGER) return;
	const [whole, fraction = ''] = normalized.split('.');
	let end = fraction.length;
	while (end && fraction[end - 1] === '0') end--;
	const canonical =
		whole.replace(/^(-?)0+(?=\d)/, '$1') + (end ? '.' + fraction.slice(0, end) : '');
	const [digits, exponent] = Math.abs(parsed).toString().split('e-');
	const plain = exponent
		? '0.' + '0'.repeat(Number(exponent) - 1) + digits.replace('.', '')
		: digits;
	if (canonical === '-0' || canonical === (parsed < 0 ? '-' : '') + plain) return parsed;
	return undefined;
}

/** Parse explicit answers so strings such as "no" turn a checkbox off. */
function checkbox(value: unknown, name: string): boolean {
	if (typeof value === 'boolean') return value;
	if (value === 1 || value === 0) return value === 1;
	if (typeof value === 'string') {
		const answer = value.trim().toLowerCase();
		if (['yes', 'true', 'ja', 'wahr', '1'].includes(answer)) return true;
		if (['no', 'false', 'nein', 'falsch', '0'].includes(answer)) return false;
	}
	throw new Error('Use Yes or No for ' + name + '. Leave it blank to keep the current value.');
}

/** Multiple choices use one line per option in a cell. Commas are part of the option name. */
function selections(field: CraftSchemaProperty, value: unknown): string[] | undefined {
	const items = typeof value === 'string' ? value.split(/\r\n?|\n/) : value;
	const invalid =
		'Use each existing choice once for ' +
		field.name +
		'. Enter one per line in the same cell or use a list from the previous step.';
	if (!Array.isArray(items)) throw new Error(invalid);
	if (!items.length) return;
	const allowed = new Set(choices(field));
	const selected = new Set<string>();
	for (const entry of items) {
		if (typeof entry !== 'string' || !entry.trim() || !allowed.has(entry) || selected.has(entry))
			throw new Error(invalid);
		selected.add(entry);
	}
	return [...selected];
}

/** Validate cell types before constructing any write requests. Blank cells preserve saved values. */
function readCell(
	field: CraftSchemaProperty,
	value: unknown,
	comma: boolean,
): string | number | boolean | string[] | undefined {
	if (value == null || (typeof value === 'string' && !value.trim())) return;
	if (field.type === 'boolean') return checkbox(value, field.name);
	if (field.type === 'multiSelect') return selections(field, value);
	if (field.type === 'number') {
		if (
			typeof value === 'number' &&
			Number.isFinite(value) &&
			Math.abs(value) <= Number.MAX_SAFE_INTEGER
		)
			return value;
		if (typeof value === 'string') {
			const parsed = decimal(value.trim(), comma);
			if (parsed !== undefined) return parsed;
		}
		throw new Error(
			'Check ' +
				field.name +
				'. Use a decimal ' +
				(comma ? 'comma' : 'point') +
				', omit thousands separators and check the number of digits.',
		);
	}
	if (typeof value !== 'string') throw new Error('Use text for ' + field.name + '.');
	if (field.type !== 'text' && !choices(field).includes(value))
		throw new Error(
			'Choose an existing option for ' + field.name + '. Run Show Column Names to see the choices.',
		);
	return value;
}

/** Generate the paste template and map user-visible names to stable Craft keys. */
export function syncTable(schema: CraftCollectionSchema) {
	const { fields, title } = collectionFields(schema);
	const supported = new Map<string, CraftSchemaProperty>();
	const excludedColumns: string[] = [];
	const names = new Set<string>();
	for (const field of fields) {
		if (typeof field.name !== 'string')
			throw new Error('Craft returned an invalid column name. Refresh the collection.');
		const name = heading(field.name);
		if (!name || names.has(name) || /[\r\n\t]/.test(field.name))
			throw new Error('Rename empty or duplicate column names in Craft before comparing rows.');
		names.add(name);
		if (['text', 'number', 'select', 'singleSelect', 'multiSelect', 'boolean'].includes(field.type))
			supported.set(name, field);
		else excludedColumns.push(field.name);
	}
	const columns = [...supported.values()].map((field) => ({
		name: field.name,
		type: field.type,
		options: choices(field),
	}));
	const header = columns
		.map((c) => (c.name.startsWith('"') ? '"' + c.name.replace(/"/g, '""') + '"' : c.name))
		.join('\t');
	return {
		template: { header, columns, excludedColumns },
		/** Normalize spreadsheet cells and input items into the same validated row format. */
		read(
			source: unknown,
			pasted: unknown,
			input: IDataObject,
			listField: unknown,
			separator: unknown,
		): IDataObject[] {
			if (source !== 'paste' && source !== 'input') throw new Error('Choose a row source.');
			if (separator !== 'point' && separator !== 'comma')
				throw new Error('Choose a decimal separator.');
			const rows = source === 'paste' ? spreadsheet(pasted) : inputRows(input, listField);
			return rows.map((row, i) => {
				const seen = new Set<string>();
				const data: IDataObject = {};
				for (const [label, raw] of row) {
					const key = heading(label);
					const field = supported.get(key);
					if (!field)
						throw new Error(
							'Unknown or unsupported column "' +
								label +
								'". Choose Show Column Names and copy the headings.',
						);
					if (seen.has(key))
						throw new Error('Duplicate column "' + label + '". Use each heading once.');
					seen.add(key);
					try {
						const value = readCell(field, raw, separator === 'comma');
						if (value !== undefined) data[field.key] = value;
					} catch (error) {
						throw new Error('Row ' + (i + 1) + '. ' + (error as Error).message);
					}
				}
				if (!data[title.key])
					throw new Error('Row ' + (i + 1) + ' needs a title in ' + (title.name || 'Title') + '.');
				return data;
			});
		},
	};
}
