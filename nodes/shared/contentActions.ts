import { NodeOperationError } from 'n8n-workflow';
import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
} from 'n8n-workflow';
import { documentItems } from '../CraftDocuments/resources/document/guided';
import { contentBlock, contentLines, sameLine, styleField } from './contentLines';
import { craftRequest, writeAdvice } from './craftRequest';
import { activePage, pageContents } from './pageTarget';
import { pageQuery, type ParagraphCredential } from './paragraph';
import { incomplete, structureName, writing } from './structure';
import { contentTarget, hasChildren, selectedText, type ContentRow } from './textTarget';

const switches = {
	addContent: 'writeContent',
	addComment: 'writeComment',
	moveParagraph: 'writeMoveParagraph',
	deleteParagraph: 'writeDeleteParagraph',
};
export type ContentAction = keyof typeof switches;

/** Resolve the same page for a preview and a write. One page is read per input item. */
export function contentRead(credential: ParagraphCredential) {
	return async function (this: IExecuteSingleFunctions, request: IHttpRequestOptions) {
		request.qs = await activePage(this, credential, pageQuery(this, credential));
		return request;
	};
}

/** Verify an ordered page, including neighbours. A successful response alone does not prove placement. */
function verifyOrder(rows: ContentRow[], ids: string[]) {
	if (rows.length !== ids.length || rows.some((r, i) => r.id !== ids[i]))
		throw new Error('Unexpected order');
}

/** Refuse to treat malformed or partial comment lists as empty. Keep author details out of results. */
function comments(row: ContentRow) {
	const metadata = row.metadata as IDataObject;
	const list = metadata?.comments;
	if (
		!metadata ||
		incomplete(metadata) ||
		row.comments != null ||
		(list !== undefined && !Array.isArray(list))
	)
		throw new Error('Cannot check the comments. Inspect the selected text in Craft.');
	const ids = new Set<string>();
	return (list ?? []).map((comment) => {
		const { id, content } = (comment ?? {}) as IDataObject;
		if (
			typeof id !== 'string' ||
			!id.trim() ||
			ids.has(id) ||
			typeof content !== 'string' ||
			incomplete(comment as IDataObject)
		)
			throw new Error('Cannot check the comments. Inspect the selected text in Craft.');
		ids.add(id);
		return { id, content };
	});
}

/** Accept both the documented single comment and the one-item envelope returned by Craft. */
function commentReceipt(response: IDataObject): string {
	const rows = response?.items;
	const id =
		rows === undefined
			? response?.commentId
			: Array.isArray(rows) &&
				  rows.length === 1 &&
				  response.commentId === undefined &&
				  !incomplete(rows[0] as IDataObject)
				? (rows[0] as IDataObject).commentId
				: null;
	if (
		incomplete(response) ||
		typeof id !== 'string' ||
		!id.trim() ||
		(response.total != null && response.total !== 1)
	)
		throw new Error('Missing comment receipt');
	return id;
}

/** Execute an explicit change once. On uncertain saves, tell the user to inspect Craft before retrying. */
export function contentAction(credential: ParagraphCredential, action: ContentAction) {
	return async function (
		this: IExecuteSingleFunctions,
		items: INodeExecutionData[],
	): Promise<INodeExecutionData[]> {
		if (items.length !== 1) throw new Error('Choose a single page and run the preview again.');
		const data = items[0].json;
		const qs = pageQuery(this, credential);
		const target = pageContents(data, qs);
		const { id, content } = target;
		const title = data.title ?? data.markdown;
		const pageTitle = typeof title === 'string' && !/[\n\r]/.test(title) ? title.trim() : '';
		const ids = content.map((r) => r.id);
		const write = writing(this, switches[action]);
		/** Include the destination and an explicit distinction between previews and unchanged writes. */
		const result = (changed: boolean, values: IDataObject) => [
			{
				...items[0],
				json: {
					pageId: id,
					...(pageTitle ? { pageTitle } : {}),
					...(qs.date ? { date: qs.date } : {}),
					...values,
					changed,
					preview: !write,
					written: write && changed,
				},
			},
		];
		/** Read the original page again, including its identity when a relative day rolled over. */
		const fresh = async () => {
			const page = await craftRequest(this, credential, '/blocks', { method: 'GET', qs });
			const saved = pageContents(page, qs);
			if (saved.id !== id) throw new Error('Page differs');
			return saved.content;
		};
		/** Never forward a remote response, an author name or credential URLs in an error. */
		const save = async (check: () => Promise<void>) => {
			try {
				await check();
			} catch (error) {
				throw new NodeOperationError(
					this.getNode(),
					'Could not confirm the change. Check the page in Craft before trying again. Turn off Write Changes and run another preview.' +
						writeAdvice(error),
				);
			}
		};

		if (action === 'addContent') {
			const lines = contentLines(this.getNodeParameter('contentLines', {}));
			const { position, slot, relativeTo } = contentTarget(this, target);
			const from =
				position.position === 'before' || position.position === 'end' ? slot - lines.length : slot;
			const existing = from < 0 ? [] : content.slice(from, from + lines.length);
			const changed =
				existing.length !== lines.length || !lines.every((line, i) => sameLine(existing[i], line));
			let blockIds = changed ? [] : existing.map((r) => r.id);
			if (write && changed)
				await save(async () => {
					const receipt = documentItems(
						await craftRequest(this, credential, '/blocks', {
							method: 'POST',
							body: { blocks: lines.map(contentBlock), position },
						}),
					);
					if (
						receipt.length !== lines.length ||
						receipt.some((r) => ids.includes(r.id) || incomplete(r))
					)
						throw new Error('Unexpected blocks');
					blockIds = receipt.map((r) => r.id);
					const rows = await fresh();
					verifyOrder(rows, [...ids.slice(0, slot), ...blockIds, ...ids.slice(slot)]);
					if (!lines.every((line, i) => sameLine(rows[slot + i], line)))
						throw new Error('Content differs');
				});
			return result(changed, {
				position: position.position,
				relativeTo,
				firstPosition: (changed ? slot : from) + 1,
				lines: lines.map((line, i) => ({
					...line,
					style: styleField.options.find((o) => o.value === line.kind)?.name,
					position: (changed ? slot : from) + i + 1,
				})),
				blockIds,
			});
		}

		if (action === 'addComment') {
			const row = selectedText(this, target, 'anchorText');
			const message = structureName(this.getNodeParameter('commentText', ''), 'comment');
			const previous = comments(content[row.position - 1]);
			let commentId = previous.find((c) => c.content === message)?.id;
			const changed = commentId === undefined;
			if (write && changed)
				await save(async () => {
					const receipt = await craftRequest(this, credential, '/comments', {
						method: 'POST',
						body: { comments: [{ blockId: row.id, content: message }] },
					});
					commentId = commentReceipt(receipt);
					const saved = (await fresh()).find((r) => r.id === row.id);
					if (
						!saved ||
						saved.markdown !== row.text ||
						previous.some((c) => c.id === commentId) ||
						!comments(saved).some((c) => c.id === commentId && c.content === message)
					)
						throw new Error('Comment differs');
				});
			return result(changed, {
				blockId: row.id,
				text: row.text,
				position: row.position,
				comment: message,
				commentId: commentId ?? '',
			});
		}

		const row = selectedText(this, target, 'paragraph');
		const index = row.position - 1;
		if (hasChildren(content, index))
			throw new Error('This paragraph has indented content. Choose a standalone paragraph.');
		const values = { blockId: row.id, text: row.text, originalPosition: row.position };
		const remaining = ids.filter((key) => key !== row.id);
		if (action === 'deleteParagraph') {
			if (comments(content[index]).length)
				throw new Error(
					'This paragraph has comments. Review it in Craft or choose another paragraph.',
				);
			if (write && this.getNodeParameter('confirmParagraph', '') !== row.text)
				throw new Error(
					'Copy the exact paragraph from the preview into Confirm Paragraph before deleting it.',
				);
			if (write)
				await save(async () => {
					const receipt = documentItems(
						await craftRequest(this, credential, '/blocks', {
							method: 'DELETE',
							body: { blockIds: [row.id] },
						}),
					);
					if (receipt.length !== 1 || receipt[0].id !== row.id || incomplete(receipt[0]))
						throw new Error('Unexpected deletion');
					verifyOrder(await fresh(), remaining);
				});
			return result(true, values);
		}

		const { position, slot, relativeTo } = contentTarget(this, target, row.id);
		const changed = index !== slot;
		if (write && changed)
			await save(async () => {
				const receipt = documentItems(
					await craftRequest(this, credential, '/blocks/move', {
						method: 'PUT',
						body: { blockIds: [row.id], position },
					}),
				);
				if (receipt.length !== 1 || receipt[0].id !== row.id || incomplete(receipt[0]))
					throw new Error('Unexpected move');
				const saved = await fresh();
				verifyOrder(saved, [...remaining.slice(0, slot), row.id, ...remaining.slice(slot)]);
				if (saved[slot].markdown !== row.text) throw new Error('Paragraph changed');
			});
		return result(changed, {
			...values,
			position: position.position,
			relativeTo,
			newPosition: slot + 1,
		});
	};
}
