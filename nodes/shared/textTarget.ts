import type { IDataObject, IExecuteSingleFunctions } from 'n8n-workflow';
import { activePage, pageContents } from './pageTarget';
import { pageQuery, pageLines, selection, type ParagraphCredential } from './paragraph';
import { craftRequest, writeAdvice } from './craftRequest';

export type ContentPage = ReturnType<typeof pageContents>;
export type ContentRow = ContentPage['content'][number];

/** Resolve the page, revision and block together. A label, a pasted ID or yesterday's choice is insufficient. */
export function selectedText(
	ctx: IExecuteSingleFunctions,
	page: ContentPage,
	key: 'paragraph' | 'anchorText' | 'nearText',
) {
	const pick = selection(ctx, key);
	const { id, rows } = pageLines(page, key !== 'paragraph');
	const row = rows.find((r) => r.id === pick.id);
	if (!row || id !== pick.page || row.revision !== pick.revision)
		throw new Error(
			'The selected text changed or belongs to a different page. Refresh the list, select the text again and check the preview.',
		);
	return row;
}

/** An indented row can belong to the preceding line even when Craft returns both at the same depth. */
export function hasChildren(content: ContentRow[], index: number): boolean {
	const row = content[index];
	return row.content != null || (content[index + 1]?.indentationLevel ?? 0) !== 0;
}

/** Reject placement that would separate a line from its indented children. */
function placementLine(
	ctx: IExecuteSingleFunctions,
	page: ContentPage,
	position: 'before' | 'after',
	key: 'anchorText' | 'nearText',
) {
	const anchor = selectedText(ctx, page, key);
	if (position === 'after' && hasChildren(page.content, anchor.position - 1))
		throw new Error(
			'This line has indented content. Choose another line or insert before the next top-level line.',
		);
	return anchor;
}

/** Return both the Craft request and the zero-based insertion point in the remaining rows. */
export function contentTarget(ctx: IExecuteSingleFunctions, page: ContentPage, sourceId?: string) {
	const { id, content } = page;
	const remaining = content.filter((r) => r.id !== sourceId);
	const position = ctx.getNodeParameter('contentPosition', 'end');
	if (position === 'start' || position === 'end')
		return {
			position: { position, pageId: id },
			slot: position === 'start' ? 0 : remaining.length,
			relativeTo: '',
		};
	if (position !== 'before' && position !== 'after')
		throw new Error('Choose a position for the content.');
	const anchor = placementLine(ctx, page, position, 'anchorText');
	if (anchor.id === sourceId)
		throw new Error('Choose a different line in Selected Text to move this paragraph next to it.');
	const index = remaining.findIndex((r) => r.id === anchor.id);
	return {
		position: { position, siblingId: anchor.id },
		slot: index + (position === 'after' ? 1 : 0),
		relativeTo: anchor.text,
	};
}

/** Resolve a relative target just before a Markdown insert or binary upload. Never forward a stale hidden ID. */
export async function nearbyPosition(
	ctx: IExecuteSingleFunctions,
	credential: ParagraphCredential,
	choice: unknown,
) {
	if (choice !== 'beforeText' && choice !== 'afterText')
		throw new Error('Choose Before Selected Text or After Selected Text.');
	const qs = await activePage(ctx, credential, pageQuery(ctx, credential, 'near'));
	let data: IDataObject;
	try {
		data = await craftRequest(ctx, credential, '/blocks', { method: 'GET', qs });
	} catch (error) {
		throw new Error(
			'Cannot read the selected page. Check the connection and select the text again.' +
				writeAdvice(error),
		);
	}
	const position = choice === 'beforeText' ? 'before' : 'after';
	const anchor = placementLine(ctx, pageContents(data, qs), position, 'nearText');
	return { position, siblingId: anchor.id };
}
