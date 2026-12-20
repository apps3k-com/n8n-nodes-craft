/* eslint-disable @n8n/community-nodes/no-restricted-imports -- vitest is a dev-only test dependency */
import { describe, expect, it } from 'vitest';
import { NodeHelpers } from 'n8n-workflow';
import type { INodeProperties, INodeTypeDescription } from 'n8n-workflow';
import { CraftDailyNotes } from '../CraftDailyNotes/CraftDailyNotes.node';
import { CraftDocuments } from '../CraftDocuments/CraftDocuments.node';

function choices(field: INodeProperties) {
	return field.options!.map((option) => {
		if (!('value' in option)) throw new Error('Expected an option');
		return option.value;
	});
}

function actions(description: INodeTypeDescription, resource: string) {
	return description.properties.filter(
		(p) => p.name === 'operation' && p.displayOptions?.show?.resource?.includes(resource),
	);
}

for (const node of [new CraftDocuments(), new CraftDailyNotes()]) {
	const documents = node.description.name === 'craftDocuments';
	describe(node.description.name + ' AI catalogue', () => {
		it('shows the default fields to consumers reading the node description directly', () => {
			const current = NodeHelpers.getVersionedNodeType(node);
			expect(node.description.properties).toEqual(current.description.properties);
			expect(node.description.version).toEqual(current.description.version);
		});

		it('resolves to v2 by default and preserves methods and credentials for both versions', () => {
			expect(NodeHelpers.getVersionedNodeType(node).description.version).toEqual([2]);
			for (const version of [1, 2]) {
				const resolved = NodeHelpers.getVersionedNodeType(node, version);
				expect(resolved.description.version).toEqual([version]);
				expect(resolved.description.usableAsTool).toBe(true);
				expect(resolved.description.credentials).toEqual(node.description.credentials);
				expect(resolved.methods).toEqual(node.methods);
			}
		});

		it.each([1, 2])(
			'exposes every action in the first selector for each v%s resource',
			(version) => {
				// n8n synthesizes AI types from the first operation selector for a resource.
				const description = NodeHelpers.getVersionedNodeType(node, version).description;
				const resources = choices(description.properties.find((p) => p.name === 'resource')!);
				let count = 0;
				for (const resource of resources) {
					const selectors = actions(description, String(resource));
					const first = choices(selectors[0]);
					expect(new Set(first)).toEqual(new Set(selectors.flatMap(choices)));
					count += first.length;
				}
				const expected = documents ? [16, 44] : [19, 33];
				expect(count).toBe(expected[version - 1]);
			},
		);

		it.each([1, 2])(
			'isolates v%s field types, resource options and nested task options',
			(version) => {
				const { properties } = NodeHelpers.getVersionedNodeType(node, version).description;
				const field = (name: string) => properties.find((p) => p.name === name);
				const collectionFields = properties.filter((p) => p.name === 'collectionId');
				expect(collectionFields.length).toBeGreaterThan(0);
				for (const selector of collectionFields) {
					expect(selector.type).toBe(version === 1 ? 'options' : 'resourceLocator');
				}
				const switches = [
					'writeSync',
					'writeParagraph',
					'writeCollection',
					'writeContent',
					'writeComment',
					'writeMoveParagraph',
					'writeDeleteParagraph',
				];
				if (documents)
					switches.push(
						'writeProject',
						'writeRestore',
						'writeFolderCreate',
						'writeFolderMove',
						'writeFolderDelete',
					);
				for (const name of switches) {
					if (version === 1) expect(field(name)).toBeUndefined();
					else expect(field(name)).toMatchObject({ type: 'boolean', default: false });
				}
				if (documents) {
					expect(field('blockId')?.type).toBe(version === 1 ? 'options' : 'resourceLocator');
					const resources = choices(field('resource')!);
					expect(resources.includes('folder')).toBe(version === 2);
					expect(resources.includes('task')).toBe(version === 2);
					expect(field('connectionScope')?.default).toBe(version === 1 ? undefined : 'selected');
				} else {
					const options = field('tasksToUpdate')!.options!;
					const values = options.flatMap((o) => ('values' in o ? o.values : []));
					expect(values.some((p) => p.name === 'repeatMode')).toBe(version === 2);
				}
			},
		);
	});
}
