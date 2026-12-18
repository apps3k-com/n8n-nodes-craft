/* eslint-disable @n8n/community-nodes/no-restricted-imports -- tests only */
import { describe, expect, it } from 'vitest';
import { CraftDocumentsApi } from '../../credentials/CraftDocumentsApi.credentials';
import { CraftDailyNotesApi } from '../../credentials/CraftDailyNotesApi.credentials';
import documents from '../CraftDocuments/CraftDocuments.node.json';
import daily from '../CraftDailyNotes/CraftDailyNotes.node.json';
import readme from '../../README.md?raw';
import history from '../../CHANGELOG.md?raw';
import manifest from '../../package.json';
import start from '../../docs/index.html?raw';
import documentsSetup from '../../docs/setup/documents/index.html?raw';
import dailySetup from '../../docs/setup/daily-notes/index.html?raw';

const base = 'https://apps3k-com.github.io/n8n-nodes-craft/';
describe('Public n8n help links', () => {
	it('keeps the package and user-facing documentation on the same public site', () => {
		expect(manifest.homepage).toBe(base);
		for (const language of ['de', 'en']) {
			expect(readme).toContain(base + 'wiki/' + language + '/');
			expect(start).toContain('start.html lang="' + language + '"');
			expect(documentsSetup).toContain('lang="' + language + '" kind="documents"');
			expect(dailySetup).toContain('lang="' + language + '" kind="daily-notes"');
		}
		expect(history).toContain(base);
		for (const source of [readme, history]) {
			expect(source).not.toMatch(/craftdocs:\/\/|https:\/\/craft-n8n\.apps3k\.com/i);
		}
	});

	it.each([
		[new CraftDocumentsApi(), documents, 'documents'],
		[new CraftDailyNotesApi(), daily, 'daily-notes'],
	] as const)('provides a matching guide for credential pair %#', (credentials, metadata, path) => {
		const target = base + 'setup/' + path + '/';
		expect(credentials.documentationUrl).toBe(target);
		expect(metadata.resources.credentialDocumentation).toEqual([{ url: target }]);
		expect(metadata.resources.primaryDocumentation).toEqual([{ url: base }]);
		expect(credentials.properties.find((p) => p.name === 'apiKey')?.typeOptions?.password).toBe(
			true,
		);
		expect(credentials.test.request.url).toBe('/connection');
	});
});
