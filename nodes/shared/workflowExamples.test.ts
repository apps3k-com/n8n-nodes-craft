/* eslint-disable @n8n/community-nodes/no-restricted-imports -- local documentation checks only */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { NodeHelpers } from 'n8n-workflow';
import type { INode, INodePropertyOptions } from 'n8n-workflow';
import { CraftDailyNotes } from '../CraftDailyNotes/CraftDailyNotes.node';
import { CraftDocuments } from '../CraftDocuments/CraftDocuments.node';

const examples = [
	['craft-inbox', ['task.get']],
	['craft-document-by-link', ['document.resolveLink', 'block.get']],
	['craft-row-preview', ['collection.upsertItem']],
	['craft-project-preview', ['document.createProject']],
	['craft-restore-preview', ['document.restore']],
	['craft-sync-preview', ['collection.syncItems']],
	['craft-paragraph-preview', ['block.editParagraph']],
	['craft-folder-preview', ['folder.create']],
	['craft-collection-create-preview', ['collection.createCollection']],
	['craft-daily-collection-preview', ['collection.createCollection']],
	['craft-choices-preview', ['collection.syncItems']],
] as const;
const nodes = {
	'n8n-nodes-craft-apps3k.craftDocuments': new CraftDocuments(),
	'n8n-nodes-craft-apps3k.craftDailyNotes': new CraftDailyNotes(),
};

describe('importable workflow examples', () => {
	for (const [file, steps] of examples) {
		it(file + ' has one manual path, no saved connection and no write enabled', () => {
			const raw = readFileSync('docs/examples/' + file + '.json', 'utf8');
			const workflow = JSON.parse(raw);
			expect(Object.keys(workflow).sort()).toEqual([
				'active',
				'connections',
				'name',
				'nodes',
				'settings',
			]);
			expect(workflow.active).toBe(false);
			expect(raw).not.toMatch(
				/credentials|webhookId|pinData|apiKey|https?:\/\/|\$env|\$credentials|\$secrets/i,
			);
			const chain: INode[] = workflow.nodes;
			expect(chain).toHaveLength(steps.length + 1);
			expect(new Set(chain.map((n) => n.id)).size).toBe(chain.length);
			expect(new Set(chain.map((n) => n.name)).size).toBe(chain.length);
			expect(chain[0].type).toBe('n8n-nodes-base.manualTrigger');
			expect(Object.keys(workflow.connections)).toHaveLength(steps.length);
			for (const [i, step] of steps.entries()) {
				const n = chain[i + 1];
				expect(workflow.connections[chain[i].name]).toEqual({
					main: [[{ node: n.name, type: 'main', index: 0 }]],
				});
				expect(n.typeVersion).toBe(2);
				expect(n.disabled).not.toBe(true);
				const p = n.parameters;
				expect(String(p.resource) + '.' + String(p.operation)).toBe(step);
				const { description } = nodes[n.type as keyof typeof nodes].getNodeType(n.typeVersion);
				const selector = description.properties.find(
					(f) => f.name === 'operation' && NodeHelpers.displayParameter(p, f, n, description),
				);
				const action = (selector?.options as INodePropertyOptions[])?.find(
					(option) => option.value === p.operation,
				);
				expect(action?.routing?.request?.method).toBe('GET');
				if (step === 'task.get') expect(p.scope).toBe('inbox');
				if (step === 'document.resolveLink') expect(p.documentLink).toBe('');
				if (step === 'folder.create') {
					expect(p).toMatchObject({
						connectionScope: 'space',
						folderLevel: 'root',
						folderName: 'Kitchen garden',
						writeFolderCreate: false,
					});
				}
				if (step === 'collection.createCollection') {
					const daily = file === 'craft-daily-collection-preview';
					expect(n.type).toBe(
						'n8n-nodes-craft-apps3k.' + (daily ? 'craftDailyNotes' : 'craftDocuments'),
					);
					expect(p).toMatchObject({
						...(daily
							? { collectionDate: 'today' }
							: { connectionScope: 'space', collectionDocument: { mode: 'list', value: '' } }),
						tableName: 'Herbs',
						titleColumn: 'Plant',
						tablePosition: daily ? 'start' : 'end',
						writeCollection: false,
						newColumns: {
							column: [
								{ name: 'Count', type: 'number' },
								{
									name: 'Season',
									type: daily ? 'singleSelect' : 'multiSelect',
									choices: 'Spring\nSummer\nAutumn',
								},
								{ name: 'In stock', type: 'boolean' },
							],
						},
					});
				}
				if (step === 'document.createProject') {
					expect(p).toMatchObject({
						connectionScope: 'space',
						destinationType: 'unsorted',
						writeProject: false,
					});
					expect(p.projectTasks).toMatchObject({
						task: [{ scheduleDate: 'today' }, { scheduleDate: 'tomorrow' }],
					});
				}
				if (step === 'document.restore') {
					expect(p).toMatchObject({
						connectionScope: 'space',
						trashDocumentId: { mode: 'list', value: '' },
						destinationType: 'unsorted',
						writeRestore: false,
					});
				}
				if (step === 'collection.syncItems') {
					expect(p).toMatchObject({
						collectionId: { mode: 'list', value: '' },
						writeLimit: 2,
						rowSource: 'paste',
						writeSync: false,
					});
					expect(p.pastedRows).toBe(
						file === 'craft-choices-preview'
							? 'Plant\tCount\tSeason\tIn stock\nMint\t2\t"Spring\nSummer"\tYes\nSage\t4\tAutumn\tNo'
							: 'Plant\tCount\nMint\t2\nSage\t4',
					);
				}
				if (step === 'block.editParagraph') {
					expect(p).toMatchObject({
						connectionScope: 'space',
						paragraphDocument: { mode: 'list', value: '' },
						paragraph: { mode: 'list', value: '' },
						newText: 'Meet on Saturday.',
						writeParagraph: false,
					});
				}
				if (step === 'block.get') {
					expect(p.blockId).toMatchObject({ mode: 'id', value: '={{ $json.id }}' });
					expect(p.maxDepth).toBe(1);
				}
				if (step === 'collection.upsertItem') {
					expect(p.writeChanges).toBe(false);
					expect(p.collectionId).toMatchObject({ mode: 'list', value: '' });
					expect(p.columns).toMatchObject({ mappingMode: 'defineBelow', value: {} });
				}
			}
		});
		it(file + ' is linked in both guides', () => {
			for (const locale of ['de', 'en']) {
				const guide = readFileSync('docs/wiki/' + locale + '/07-development.md', 'utf8');
				expect(guide).toContain('../../examples/' + file + '.json');
			}
		});
	}
});
