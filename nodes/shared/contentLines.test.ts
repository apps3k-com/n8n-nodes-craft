/* eslint-disable @n8n/community-nodes/no-restricted-imports -- vitest is a dev dependency */
import { describe, it, expect } from 'vitest';
import type { IDataObject } from 'n8n-workflow';
import { contentLines, contentBlock, sameLine, languageField, styleField } from './contentLines';

const styles: Array<[string, IDataObject, string]> = [
	['paragraph', {}, 'Hello'],
	['h1', { textStyle: 'h1' }, '# Hello'],
	['h2', { textStyle: 'h2' }, '## Hello'],
	['h3', { textStyle: 'h3' }, '### Hello'],
	['h4', { textStyle: 'h4' }, '#### Hello'],
	['bullet', { listStyle: 'bullet' }, '- Hello'],
	['numbered', { listStyle: 'numbered' }, '42. Hello'],
	['task', { listStyle: 'task' }, '- [ ] Hello'],
	['toggle', { listStyle: 'toggle' }, '+ Hello'],
	['quote', { decorations: ['quote'] }, '> Hello'],
	['callout', { decorations: ['callout'] }, '<callout>Hello</callout>'],
	['caption', { textStyle: 'caption' }, '<caption>Hello</caption>'],
];
describe('Guided content lines', () => {
	it('exposes only tested styles and defaults to an ordinary paragraph and plain code', () => {
		expect(styleField.options.map((o) => o.value).sort()).toEqual(
			[...styles.map((s) => s[0]), 'line', 'code'].sort(),
		);
		expect(
			contentLines({
				line: [
					{ text: '  Hi ', language: 'hidden' },
					{ kind: 'line', text: 'not sent' },
					{ kind: 'code', text: 'a\r\n b' },
				],
			}),
		).toEqual([
			{ kind: 'paragraph', text: 'Hi' },
			{ kind: 'line', text: '' },
			{ kind: 'code', text: 'a\n b', language: 'plaintext' },
		]);
		expect(contentLines({ line: Array(20).fill({ kind: 'line' }) })).toHaveLength(20);
	});
	it.each(styles)(
		'sends and verifies %s independently of its position',
		(kind, style, markdown) => {
			const [line] = contentLines({ line: [{ kind, text: 'Hello' }] });
			expect(contentBlock(line)).toEqual({ type: 'text', markdown: 'Hello', ...style });
			const read = {
				type: 'text',
				markdown,
				...style,
				...(kind === 'task' ? { taskInfo: { state: 'todo' } } : {}),
			};
			expect(sameLine(read, line)).toBe(true);
			for (const extra of [
				{ indentationLevel: 1 },
				{ markdown: markdown + '!' },
				{ type: 'page' },
				{ listStyle: 'incorrect' },
				{ decorations: ['extra'] },
			])
				expect(sameLine({ ...read, ...extra }, line)).toBe(false);
			if (kind === 'task')
				expect(sameLine({ ...read, taskInfo: { state: 'done' } }, line)).toBe(false);
		},
	);
	it('never sends hidden text for a divider and checks the resulting line style', () => {
		const [line] = contentLines({ line: [{ kind: 'line', text: 'old', language: 'python' }] });
		const payload = contentBlock(line);
		expect(payload).toEqual({ type: 'line', lineStyle: 'regular' });
		expect(sameLine(payload, line)).toBe(true);
		expect(sameLine({ ...payload, lineStyle: 'strong' }, line)).toBe(false);
	});
	it.each(languageField.options)('preserves code verbatim for $value', ({ value: language }) => {
		const text = '  # code\n  print("A+B")';
		const [line] = contentLines({ line: [{ kind: 'code', text, language }] });
		const payload = contentBlock(line);
		expect(payload).toEqual({ type: 'code', rawCode: text, language });
		expect(sameLine(payload, line)).toBe(true);
		expect(sameLine({ ...payload, rawCode: text.trim() }, line)).toBe(false);
		expect(sameLine({ ...payload, language: 'other' }, line)).toBe(false);
	});
	it.each([
		['3. Mai 2027', '3\\. Mai 2027'],
		['# Day *1*', '\\# Day \\*1\\*'],
		['<Tag>', '\\<Tag\\>'],
		['- [ ] Done?', '\\- \\[ \\] Done?'],
		['https://example.org', 'https\\://example\\.org'],
		['A_B @mail', 'A\\_B \\@mail'],
		['~a~ | b+c!', '\\~a\\~ \\| b\\+c\\!'],
		['[link](text)', '\\[link\\]\\(text\\)'],
		['`abc` \\path', '\\`abc\\` \\\\path'],
		['A = B', 'A \\= B'],
		['Grüße & Öl 🌱', 'Grüße & Öl 🌱'],
	])('protects literal text %s from Markdown interpretation', (text, markdown) => {
		expect(contentBlock({ kind: 'paragraph', text })).toEqual({ type: 'text', markdown });
	});
	it.each(
		[
			null,
			{},
			[],
			Array(21).fill({ kind: 'line' }),
			[null],
			[{}],
			[{ text: '\u200B' }],
			[{ text: 'a\nb' }],
			[{ text: 1 }],
			[{ text: 'test', kind: '__proto__' }],
			[{ text: 'x', kind: 'constructor' }],
			[{ kind: 'other' }],
			[{ kind: 'code', text: ' \n' }],
			[{ kind: 'code', text: 'bad\0' }],
			[{ kind: 'code', text: 'hi', language: 'constructor' }],
		].map((line) => ({ line })),
	)('rejects invalid input %#', (value) =>
		expect(() => contentLines(value)).toThrow(/line|code|style|text|language/i),
	);
});
