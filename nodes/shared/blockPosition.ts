import type { IDataObject, IExecuteSingleFunctions, IHttpRequestOptions } from 'n8n-workflow';
import { nearbyPosition } from './textTarget';
import { resolveResourceId } from './resourceLocator';

type Parent = 'pageId' | 'date';

interface Target {
	position?: string;
	referenceBlockId?: unknown;
	pageId?: unknown;
	date?: unknown;
}

/** Craft expects one of a page, a day or a sibling. Ignore stale hidden values. */
function blockPosition(parent: Parent, values: Target): IDataObject {
	const position = values.position ?? 'end';
	if (position === 'before' || position === 'after') {
		const siblingId = resolveResourceId(values.referenceBlockId).trim();
		if (!siblingId) throw new Error('Choose a reference block for Before or After.');
		return { position, siblingId };
	}
	if (position !== 'start' && position !== 'end') throw new Error('Choose a valid block position.');
	if (parent === 'date') {
		const date = resolveResourceId(values.date ?? 'today').trim();
		if (!date) throw new Error('Choose a target date for this daily note.');
		return { position, date };
	}
	const pageId = resolveResourceId(values.pageId).trim();
	if (!pageId) throw new Error('Choose a target document for Start or End.');
	return { position, pageId };
}

/** Build an insert request from either a legacy ID or a resource locator. */
export function createBlockInsert(parent: Parent) {
	return async function (
		this: IExecuteSingleFunctions,
		request: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		const mode = this.getNodeParameter('positionType', 'end') as string;
		const position =
			mode === 'beforeText' || mode === 'afterText'
				? await nearbyPosition(
						this,
						parent === 'date' ? 'craftDailyNotesApi' : 'craftDocumentsApi',
						mode,
					)
				: blockPosition(parent, {
						position: mode,
						referenceBlockId: this.getNodeParameter('referenceBlockId', ''),
						[parent]:
							parent === 'pageId'
								? this.getNodeParameter('targetPageId', '')
								: this.getNodeParameter('targetDate', 'today'),
					});
		const markdown = String(this.getNodeParameter('markdownContent', '') ?? '');
		request.body = { blocks: [{ type: 'text', markdown }], position };
		return request;
	};
}

/** Preserve the separately validated list of IDs when moving blocks. */
export function createBlockMove(parent: Parent) {
	return async function (
		this: IExecuteSingleFunctions,
		request: IHttpRequestOptions,
	): Promise<IHttpRequestOptions> {
		const { positionValues } = this.getNodeParameter('position', {}) as { positionValues?: Target };
		request.body = {
			...(request.body as IDataObject),
			position: blockPosition(parent, positionValues ?? {}),
		};
		return request;
	};
}
