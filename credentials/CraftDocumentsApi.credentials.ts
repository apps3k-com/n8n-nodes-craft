import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class CraftDocumentsApi implements ICredentialType {
	name = 'craftDocumentsApi';

	displayName = 'Craft Documents API';

	icon: Icon = { light: 'file:../icons/craft.svg', dark: 'file:../icons/craft.dark.svg' };

	documentationUrl = 'https://apps3k-com.github.io/n8n-nodes-craft/setup/documents/';

	properties: INodeProperties[] = [
		{
			displayName: 'API URL',
			name: 'apiUrl',
			type: 'string',
			default: '',
			required: true,
			placeholder: 'https://connect.craft.do/links/YOUR_ID/api/v1',
			description:
				'Copy the API URL from your Selected Documents or All Documents (Space) connection in Craft. Keep the API key in the separate field below.',
		},
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Paste the API key from the same Craft connection. Enter the key alone, without the word Bearer.',
		},
	];

	// Authentication is a separate Bearer token (the API URL no longer carries it).
	// n8n applies this block to every declarative request AND to the credential test below.
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	// Credential test: GET /connection is a lightweight validity check that returns
	// space metadata. Uniform across both connection types and cheaper than listing.
	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.apiUrl}}',
			url: '/connection',
			method: 'GET',
		},
	};
}
