import type {
	IDataObject,
	IExecuteSingleFunctions,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
} from 'n8n-workflow';

/** Runs a request against the configured Craft connection. */
export async function craftRequest(
	ctx: ILoadOptionsFunctions | IExecuteSingleFunctions,
	credentialName: string,
	url: string,
	request: Pick<IHttpRequestOptions, 'method' | 'body' | 'qs'>,
): Promise<IDataObject> {
	const credentials = await ctx.getCredentials(credentialName);
	const baseUrl = (credentials.apiUrl as string).replace(/\/$/, '');
	const options: IHttpRequestOptions = {
		...request,
		url: `${baseUrl}${url}`,
		json: true,
		headers: { Accept: 'application/json' },
	};
	return (await ctx.helpers.httpRequestWithAuthentication.call(
		ctx,
		credentialName,
		options,
	)) as IDataObject;
}

/** Give actionable guidance without forwarding remote messages, URLs or content to the editor. */
export function writeAdvice(error: unknown): string {
	const e = error as { statusCode?: number; httpCode?: string; response?: { status?: number } };
	switch (Number(e?.response?.status ?? e?.statusCode ?? e?.httpCode)) {
		case 401:
			return ' Check the Craft connection and its credentials.';
		case 403:
			return ' Check that your Craft connection has write permission.';
		case 429:
			return ' Wait for the Craft rate limit to reset before running another preview.';
		default:
			return '';
	}
}
