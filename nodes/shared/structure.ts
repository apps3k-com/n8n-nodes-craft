import type { IDataObject, IExecuteSingleFunctions } from 'n8n-workflow';

/** Reject invisible names and line breaks before they can become ambiguous picker entries. */
export function structureName(value: unknown, label: string): string {
	if (
		typeof value !== 'string' ||
		!/[^\s\p{Cf}]/u.test(value) ||
		/[\p{Cc}\u2028\u2029]/u.test(value)
	)
		throw new Error('Enter a ' + label + ' on one line.');
	return value.trim();
}

/** Compare labels consistently without changing the spelling sent to Craft. */
export function nameKey(value: string): string {
	return value.trim().normalize('NFC').toLowerCase();
}

/** A partial response is insufficient to exclude duplicates or confirm an empty target. */
export function incomplete(data: IDataObject): boolean {
	return (
		!data ||
		Boolean(
			data.error ||
				(Array.isArray(data.errors) ? data.errors.length : data.errors) ||
				data.hasMore ||
				data.nextCursor ||
				data.nextPageToken ||
				data.nextPage,
		)
	);
}

/** Require a local opt-in and one incoming item for each structural write. */
export function writing(ctx: IExecuteSingleFunctions, key: string): boolean {
	const enabled = ctx.getNodeParameter(key, false) === true;
	if (enabled && ctx.getExecuteData().data.main?.[0]?.length !== 1)
		throw new Error('Send one input item at a time. Check the preview before saving.');
	return enabled;
}
