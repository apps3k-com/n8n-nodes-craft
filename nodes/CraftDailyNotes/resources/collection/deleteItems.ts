/**
 * COLLECTION DELETE ITEMS OPERATION
 * DELETE /collections/{collectionId}/items - Delete collection items
 */
import type { INodeProperties } from 'n8n-workflow';
import { createIdListPreSend } from '../../../shared/idList';
import { collectionLocatorProperties } from '../../../shared/resourceLocator';

const showOnlyForCollectionDeleteItems = { operation: ['deleteItems'], resource: ['collection'] };

export const collectionDeleteItemsDescription: INodeProperties[] = [
	...collectionLocatorProperties({ show: showOnlyForCollectionDeleteItems }),

	// Item IDs to delete - parameter name matches API spec
	{
		displayName: 'Item IDs',
		name: 'idsToDelete',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'ID1, ID2, ID3 or ["ID1", "ID2"]',
		description:
			'Item IDs to delete. Provide as comma-separated values or JSON array. Non-existent IDs will be silently skipped.',
		displayOptions: { show: showOnlyForCollectionDeleteItems },
		routing: { send: { preSend: [createIdListPreSend('idsToDelete')] } },
	},
];
