import type { IDataObject, INodeProperties } from 'n8n-workflow';
import { structureName } from './structure';

export const styleField = {
	displayName: 'Style',
	name: 'kind',
	type: 'options',
	default: 'paragraph',
	noDataExpression: true,
	options: [
		{ name: 'Bullet Point', value: 'bullet' },
		{ name: 'Callout', value: 'callout' },
		{ name: 'Caption', value: 'caption' },
		{ name: 'Checklist Item', value: 'task' },
		{ name: 'Code Block', value: 'code' },
		{ name: 'Divider', value: 'line' },
		{ name: 'Heading 1', value: 'h1' },
		{ name: 'Heading 2', value: 'h2' },
		{ name: 'Heading 3', value: 'h3' },
		{ name: 'Heading 4', value: 'h4' },
		{ name: 'Numbered Item', value: 'numbered' },
		{ name: 'Paragraph', value: 'paragraph' },
		{ name: 'Quote', value: 'quote' },
		{ name: 'Toggle', value: 'toggle' },
	],
} satisfies INodeProperties;
export const languageField = {
	displayName: 'Language',
	name: 'language',
	type: 'options',
	default: 'plaintext',
	displayOptions: { show: { kind: ['code'] } },
	options: [
		{ name: 'Bash', value: 'bash' },
		{ name: 'CSS', value: 'css' },
		{ name: 'HTML', value: 'html' },
		{ name: 'JavaScript', value: 'javascript' },
		{ name: 'JSON', value: 'json' },
		{ name: 'Markdown', value: 'markdown' },
		{ name: 'Plain Text', value: 'plaintext' },
		{ name: 'Python', value: 'python' },
		{ name: 'SQL', value: 'sql' },
		{ name: 'TypeScript', value: 'typescript' },
		{ name: 'XML', value: 'xml' },
		{ name: 'YAML', value: 'yaml' },
	],
} satisfies INodeProperties;
export interface ContentLine extends IDataObject {
	kind: string;
	text: string;
	language?: string;
}

/** Collect at most twenty ordered lines and discard hidden fields after a style change. */
export function contentLines(value: unknown): ContentLine[] {
	const rows = (value as IDataObject)?.line;
	if (!Array.isArray(rows) || !rows.length || rows.length > 20)
		throw new Error('Add between 1 and 20 lines in Content. You can drag the lines into order.');
	return rows.map((row, index) => {
		const {
			kind = styleField.default,
			text,
			language = languageField.default,
		} = (row ?? {}) as IDataObject;
		const label = 'line ' + (index + 1);
		if (!row || typeof kind !== 'string' || !styleField.options.some((o) => o.value === kind))
			throw new Error('Choose a style for ' + label + '.');
		if (kind === 'line') return { kind, text: '' };
		if (kind === 'code') {
			if (typeof text !== 'string' || !text.trim() || text.includes('\0'))
				throw new Error('Enter code for ' + label + '.');
			if (typeof language !== 'string' || !languageField.options.some((o) => o.value === language))
				throw new Error('Choose a language for ' + label + '.');
			return { kind, text: text.replace(/\r\n?/g, '\n'), language };
		}
		return { kind, text: structureName(text, 'text for ' + label) };
	});
}

/** Escape Craft Markdown triggers, including dates beginning with a number, URLs and HTML-like text. */
export function contentBlock({ kind, text, language }: ContentLine): IDataObject {
	if (kind === 'line') return { type: 'line', lineStyle: 'regular' };
	if (kind === 'code') return { type: 'code', rawCode: text, language };
	const block: IDataObject = {
		type: 'text',
		markdown: text.replace(/[\\*_\x60~[\]<>+#.\-!|@():=]/g, '\\$&'),
	};
	if (kind === 'quote' || kind === 'callout') block.decorations = [kind];
	else if (kind === 'caption' || /^h[1-4]$/.test(kind)) block.textStyle = kind;
	else if (kind !== 'paragraph') block.listStyle = kind;
	return block;
}

/** Craft returns visible Markdown markers and renumbers lists. Match the actual style as well as the text. */
export function sameLine(row: IDataObject, line: ContentLine): boolean {
	const { kind, text, language } = line;
	if ((row.indentationLevel ?? 0) !== 0) return false;
	if (kind === 'line') return row.type === 'line' && row.lineStyle === 'regular';
	if (kind === 'code')
		return row.type === 'code' && row.rawCode === text && row.language === language;
	if (row.type !== 'text' || typeof row.markdown !== 'string') return false;
	const expected = contentBlock(line);
	if (
		(row.textStyle ?? 'body') !== (expected.textStyle ?? 'body') ||
		(row.listStyle ?? 'none') !== (expected.listStyle ?? 'none') ||
		JSON.stringify(row.decorations ?? []) !== JSON.stringify(expected.decorations ?? [])
	)
		return false;
	if (kind === 'numbered')
		return /^\d+\. /.test(row.markdown) && row.markdown.replace(/^\d+\. /, '') === text;
	if (kind === 'caption' || kind === 'callout')
		return row.markdown === '<' + kind + '>' + text + '</' + kind + '>';
	if (kind === 'task' && (row.taskInfo as IDataObject)?.state !== 'todo') return false;
	const markers: Record<string, string> = {
		h1: '# ',
		h2: '## ',
		h3: '### ',
		h4: '#### ',
		bullet: '- ',
		task: '- [ ] ',
		toggle: '+ ',
		quote: '> ',
		paragraph: '',
	};
	return row.markdown === markers[kind] + text;
}
