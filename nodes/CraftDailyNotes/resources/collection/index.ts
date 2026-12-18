/**
 * COLLECTION RESOURCE INDEX
 * Shared operations and node-specific fields.
 */
import type { INodeProperties } from 'n8n-workflow';

import { collectionListDescription } from './list';
import { collectionGetSchemaDescription } from './getSchema';
import { collectionGetItemsDescription } from './getItems';
import { collectionAddItemsDescription } from './addItems';
import { collectionUpdateItemsDescription } from './updateItems';
import { collectionDeleteItemsDescription } from './deleteItems';
import { collectionOperations } from '../../../shared/collectionOperations';

export const collectionDescription: INodeProperties[] = [
	...collectionOperations('craftDailyNotesApi'),
	...collectionListDescription,
	...collectionGetSchemaDescription,
	...collectionGetItemsDescription,
	...collectionAddItemsDescription,
	...collectionUpdateItemsDescription,
	...collectionDeleteItemsDescription,
];
