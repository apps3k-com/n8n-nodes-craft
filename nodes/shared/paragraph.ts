import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodeListSearchResult,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { activePage, pageContents } from './pageTarget';
import { documentItems } from '../CraftDocuments/resources/document/guided';
import { craftDate } from './craftDate';
import { craftRequest, writeAdvice } from './craftRequest';
import { resolveResourceId } from './resourceLocator';

type Context = IExecuteSingleFunctions | ILoadOptionsFunctions;
export type ParagraphCredential = 'craftDocumentsApi' | 'craftDailyNotesApi';
const refresh = 'Choose Paragraph again. The text may have changed, moved or been removed.';

/** Use a single plain line so that the Markdown field cannot change the block type. */
function isPlain(value: unknown): value is string {
	return (
		typeof value === 'string' &&
		value.length > 0 &&
		value.trim() === value &&
		!/[\p{Cc}\u2028\u2029*_`~[\]<>\\|]/u.test(value) &&
		!/^(?:#|[-+]\s|\d+[.)]\s|---|={3})/.test(value)
	);
}

/** Request only the first level. A date and a document ID are mutually exclusive. */
export function pageQuery(
	ctx: Context,
	credential: ParagraphCredential,
	prefix: 'paragraph' | 'near' = 'paragraph',
): IDataObject {
	const common = { maxDepth: 1, fetchMetadata: true };
	if (credential === 'craftDailyNotesApi')
		return {
			...common,
			date: craftDate(ctx.getNodeParameter(prefix + 'Date', 'today'), 'Daily Note Date'),
		};
	const id = resolveResourceId(ctx.getNodeParameter(prefix + 'Document', ''));
	if (!id) throw new Error('Choose a document before searching for a paragraph.');
	return { ...common, id };
}

export interface Paragraph {
	id: string;
	text: string;
	revision: string;
	position: number;
}

/** Only unformatted standalone text can be selected as a paragraph. */
function plainBlock(block: IDataObject): boolean {
	return (
		isPlain(block.markdown) &&
		block.taskInfo == null &&
		(block.textStyle == null || block.textStyle === 'body') &&
		(block.listStyle == null || block.listStyle === 'none') &&
		['decorations', 'color', 'colorDark', 'font', 'styling', 'content', 'link'].every(
			(key) => block[key] == null,
		)
	);
}

/** Use the same first-level labels and revision checks for both searching and executing. */
export function pageLines({ id, content }: ReturnType<typeof pageContents>, includeStyled = false) {
	const rows: Paragraph[] = [];
	for (const [index, block] of content.entries()) {
		const revision = (block.metadata as IDataObject)?.lastModifiedAt;
		if (
			block.type !== 'text' ||
			typeof block.markdown !== 'string' ||
			!block.markdown.trim() ||
			(block.indentationLevel ?? 0) !== 0 ||
			(!includeStyled && !plainBlock(block)) ||
			typeof revision !== 'string' ||
			!Number.isFinite(Date.parse(revision))
		)
			continue;
		rows.push({ id: block.id, text: block.markdown, revision, position: index + 1 });
	}
	return { id, rows };
}

/** Store only the page, block and revision in the value. Show the text and position as the label. */
export function paragraphSearch(
	credential: ParagraphCredential,
	mode: 'plain' | 'content' | 'near' = 'plain',
) {
	return async function (
		this: ILoadOptionsFunctions,
		filter = '',
		paginationToken?: string,
	): Promise<INodeListSearchResult> {
		const offset = Number(paginationToken ?? 0);
		if (!Number.isSafeInteger(offset) || offset < 0) throw new Error('Refresh the paragraph list.');
		const qs = await activePage(
			this,
			credential,
			pageQuery(this, credential, mode === 'near' ? 'near' : 'paragraph'),
		);
		let page: IDataObject;
		try {
			page = await craftRequest(this, credential, '/blocks', { method: 'GET', qs });
		} catch (error) {
			throw new Error(
				'Check that the document or daily note exists and your connection can read it.' +
					writeAdvice(error),
			);
		}
		const { id, rows } = pageLines(pageContents(page, qs), mode !== 'plain');
		if (!rows.length)
			throw new Error(
				mode !== 'plain'
					? 'No text found. Add a heading or paragraph at the top level in Craft and refresh the list.'
					: 'No editable paragraphs. Add a plain line at the top level in Craft and refresh the list.',
			);
		const query = filter.trim().toLowerCase();
		const matches = rows.filter((row) => row.text.toLowerCase().includes(query));
		return {
			results: matches.slice(offset, offset + 100).map((row) => ({
				name:
					row.position + ' · ' + (row.text.length > 95 ? row.text.slice(0, 94) + '…' : row.text),
				value: JSON.stringify([id, row.id, row.revision]),
				description: 'Last changed ' + row.revision,
			})),
			...(matches.length > offset + 100 ? { paginationToken: String(offset + 100) } : {}),
		};
	};
}

/** A raw ID lacks the parent and revision needed to protect a user selection. */
export function selection(
	ctx: IExecuteSingleFunctions,
	key: 'paragraph' | 'anchorText' | 'nearText' = 'paragraph',
) {
	const invalid =
		key === 'paragraph'
			? refresh
			: 'Choose Selected Text again. Search the current document or daily note.';
	const value = resolveResourceId(ctx.getNodeParameter(key, ''));
	let parts: unknown;
	try {
		parts = JSON.parse(value);
	} catch {
		throw new Error(invalid);
	}
	if (
		!Array.isArray(parts) ||
		parts.length !== 3 ||
		!parts.every((p) => typeof p === 'string' && p.trim())
	)
		throw new Error(invalid);
	const [page, id, revision] = parts as string[];
	return { page, id, revision };
}

/** Resolve the page before declarative routing reads the current text. */
export function paragraphRead(credential: ParagraphCredential) {
	return async function (this: IExecuteSingleFunctions, request: IHttpRequestOptions) {
		selection(this);
		request.qs = await activePage(this, credential, pageQuery(this, credential));
		return request;
	};
}

/** Save a single reviewed paragraph and verify both its ID and its plain text in the parent. */
export function paragraphEdit(credential: ParagraphCredential) {
	return async function (
		this: IExecuteSingleFunctions,
		items: INodeExecutionData[],
	): Promise<INodeExecutionData[]> {
		if (items.length !== 1) throw new Error(refresh);
		const target = selection(this);
		const qs = pageQuery(this, credential);
		const page = pageLines(pageContents(items[0].json, qs));
		const row = page.rows.find((r) => r.id === target.id);
		if (page.id !== target.page || !row) throw new Error(refresh);
		const write = this.getNodeParameter('writeParagraph', false) === true;
		const replacement = this.getNodeParameter('newText', '');
		if (!isPlain(replacement))
			throw new Error(
				'Enter one plain line in New Text. Remove extra spaces, line breaks and Markdown formatting.',
			);
		if (write && this.getExecuteData().data.main?.[0]?.length !== 1)
			throw new Error('Send one input item at a time when editing a paragraph.');
		const changed = row.text !== replacement;
		if (changed && row.revision !== target.revision) throw new Error(refresh);
		const written = write && changed;
		if (written) {
			try {
				const saved = await craftRequest(this, credential, '/blocks', {
					method: 'PUT',
					body: { blocks: [{ id: row.id, markdown: replacement }] },
				});
				const receipt = documentItems(saved);
				if (receipt.length !== 1 || receipt[0].id !== row.id || receipt[0].markdown !== replacement)
					throw new Error('Unconfirmed paragraph');
				const fresh = pageLines(
					pageContents(await craftRequest(this, credential, '/blocks', { method: 'GET', qs }), qs),
				);
				if (
					fresh.id !== page.id ||
					!fresh.rows.some((item) => item.id === row.id && item.text === replacement)
				)
					throw new Error('Paragraph differs');
			} catch (error) {
				throw new NodeOperationError(
					this.getNode(),
					'Could not confirm the paragraph. Check the text in Craft, choose the paragraph again and run a preview.' +
						writeAdvice(error),
				);
			}
		}
		return [
			{
				...items[0],
				json: {
					id: row.id,
					pageId: page.id,
					position: row.position,
					original: row.text,
					replacement,
					changed,
					preview: !write,
					written,
				},
			},
		];
	};
}
