import type { INodeProperties } from 'n8n-workflow';

/** Both document-wide and single-page searches can return the complete matching blocks. */
export const fetchBlocksOption: INodeProperties = {
	displayName: 'Include Matching Blocks',
	name: 'fetchBlocks',
	type: 'boolean',
	default: false,
	description: 'Whether to include the full matching blocks, including their IDs and formatting',
	routing: { send: { type: 'query', property: 'fetchBlocks' } },
};
