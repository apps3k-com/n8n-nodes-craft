import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodeListSearchResult,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { documentKey } from '../CraftDocuments/shared/documentFilter';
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
function pageQuery(ctx: Context, credential: ParagraphCredential): IDataObject {
	const common = { maxDepth: 1, fetchMetadata: true };
	if (credential === 'craftDailyNotesApi')
		return {
			...common,
			date: craftDate(ctx.getNodeParameter('paragraphDate', 'today'), 'Daily Note Date'),
		};
	const id = resolveResourceId(ctx.getNodeParameter('paragraphDocument', ''));
	if (!id) throw new Error('Choose a document before searching for a paragraph.');
	return { ...common, id };
}

/** Direct block access can still succeed in Trash. Verify the parent before each lookup. */
async function activePage(ctx: Context, credential: ParagraphCredential) {
	const qs = pageQuery(ctx, credential);
	if (typeof qs.id !== 'string') return qs;
	const key = documentKey(qs.id);
	/** Keep connection URLs and remote error details out of the picker. */
	const list = async (query?: IDataObject) => {
		try {
			return documentItems(
				await craftRequest(ctx, credential, '/documents', {
					method: 'GET',
					...(query ? { qs: query } : {}),
				}),
			);
		} catch (error) {
			throw new Error(
				'Could not verify the document list and Trash. Check your connection.' + writeAdvice(error),
			);
		}
	};
	const docs = await list();
	if (!docs.some((doc) => documentKey(doc.id) === key && !doc.isDeleted))
		throw new Error('Select an available document from the list. Check your connection and Trash.');
	if (ctx.getNodeParameter('connectionScope', 'selected') === 'space') {
		const bin = await list({ location: 'trash' });
		if (bin.some((doc) => documentKey(doc.id) === key))
			throw new Error('This document is in Trash. Choose an active document.');
	}
	return qs;
}

interface Paragraph {
	id: string;
	text: string;
	revision: string;
	position: number;
}

/** Do not offer headings, formatted text, tasks or children of nested pages for editing. */
function readPage(data: IDataObject, qs: IDataObject) {
	const id = data?.id;
	if (
		typeof id !== 'string' ||
		!id.trim() ||
		data.type !== 'page' ||
		!Array.isArray(data.content) ||
		(typeof qs.id === 'string' && documentKey(qs.id) !== documentKey(id)) ||
		data.error ||
		(Array.isArray(data.errors) ? data.errors.length : data.errors) ||
		data.hasMore ||
		data.nextCursor
	)
		throw new Error('Craft did not return the expected page. Check the document or daily note.');
	const ids = new Set([documentKey(id)]);
	const rows: Paragraph[] = [];
	for (const [index, entry] of data.content.entries()) {
		const block = entry as IDataObject;
		if (typeof block?.id !== 'string' || !block.id.trim() || ids.has(documentKey(block.id)))
			throw new Error('The page contains missing or duplicate IDs. Refresh the paragraph list.');
		ids.add(documentKey(block.id));
		const revision = (block.metadata as IDataObject)?.lastModifiedAt;
		if (
			block.type !== 'text' ||
			!isPlain(block.markdown) ||
			block.taskInfo != null ||
			(block.textStyle != null && block.textStyle !== 'body') ||
			(block.listStyle != null && block.listStyle !== 'none') ||
			['decorations', 'color', 'colorDark', 'font', 'styling', 'content', 'link'].some(
				(k) => block[k] != null,
			) ||
			typeof revision !== 'string' ||
			!Number.isFinite(Date.parse(revision))
		)
			continue;
		rows.push({ id: block.id, text: block.markdown, revision, position: index + 1 });
	}
	return { id, rows };
}

/** Store only the page, block and revision in the value. Show the text and position as the label. */
export function paragraphSearch(credential: ParagraphCredential) {
	return async function (
		this: ILoadOptionsFunctions,
		filter = '',
		paginationToken?: string,
	): Promise<INodeListSearchResult> {
		const offset = Number(paginationToken ?? 0);
		if (!Number.isSafeInteger(offset) || offset < 0) throw new Error('Refresh the paragraph list.');
		const qs = await activePage(this, credential);
		let page: IDataObject;
		try {
			page = await craftRequest(this, credential, '/blocks', { method: 'GET', qs });
		} catch (error) {
			throw new Error(
				'Check that the document or daily note exists and your connection can read it.' +
					writeAdvice(error),
			);
		}
		const { id, rows } = readPage(page, qs);
		if (!rows.length)
			throw new Error(
				'No editable paragraphs. Add a plain line at the top level in Craft and refresh the list.',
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
function selection(ctx: IExecuteSingleFunctions) {
	const value = resolveResourceId(ctx.getNodeParameter('paragraph', ''));
	let parts: unknown;
	try {
		parts = JSON.parse(value);
	} catch {
		throw new Error(refresh);
	}
	if (
		!Array.isArray(parts) ||
		parts.length !== 3 ||
		!parts.every((p) => typeof p === 'string' && p.trim())
	)
		throw new Error(refresh);
	const [page, id, revision] = parts as string[];
	return { page, id, revision };
}

/** Resolve the page before declarative routing reads the current text. */
export function paragraphRead(credential: ParagraphCredential) {
	return async function (this: IExecuteSingleFunctions, request: IHttpRequestOptions) {
		selection(this);
		request.qs = await activePage(this, credential);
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
		const page = readPage(items[0].json, qs);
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
				const fresh = readPage(
					await craftRequest(this, credential, '/blocks', { method: 'GET', qs }),
					qs,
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
