/** Exercise the registered operations, saved controls and binary routing through n8n itself. */
module.exports = function contentFixture() {
	const scenarios = [],
		expected = [],
		replies = [];
	const locator = (value) => ({ __rl: true, mode: 'list', value });
	function read(path, query, result) {
		expected.push({ method: 'GET', path, query, body: undefined });
		replies.push(result);
	}
	function write(method, path, body, items, query = {}) {
		expected.push({ method, path, query, body });
		replies.push({ items });
	}
	for (const daily of [false, true]) {
		const pageId = daily ? 'note-target' : 'page-target';
		const type = daily ? 'craftDailyNotes' : 'craftDocuments';
		const revision = '2026-03-01T10:12:34.500Z';
		const paragraph = locator(JSON.stringify([pageId, 'plain', revision]));
		const anchorText = locator(JSON.stringify([pageId, 'heading', revision]));
		const meta = { lastModifiedAt: revision };
		const intro = { type: 'text', id: 'plain', markdown: 'Check the list', metadata: meta };
		const heading = {
			type: 'text',
			id: 'heading',
			textStyle: 'h2',
			markdown: '## Visit',
			metadata: meta,
		};
		const original = [intro, heading];
		const parent = daily ? { paragraphDate: 'today' } : { paragraphDocument: locator(pageId) };
		const near = daily
			? { nearDate: 'today', nearText: anchorText }
			: { nearDocument: locator(pageId), nearText: anchorText };
		const page = (content) =>
			read(
				'/blocks',
				{ ...(daily ? { date: 'today' } : { id: pageId }), maxDepth: '1', fetchMetadata: 'true' },
				{ id: pageId, type: 'page', content },
			);
		function step(name, operation, values, rows = original, resource = 'block') {
			scenarios.push([
				type + ' ' + name,
				2,
				{ resource, operation, ...(daily ? {} : { connectionScope: 'space' }), ...values },
				type,
			]);
			if (!daily) {
				read('/documents', {}, { items: [{ id: pageId, title: 'Plan' }] });
				read('/documents', { location: 'trash' }, { items: [] });
			}
			page(rows);
		}
		scenarios.push([
			type + ' local day',
			2,
			{ resource: 'connection', operation: 'getInfo' },
			type,
		]);
		read(
			'/connection',
			{},
			{
				space: {
					name: 'Example',
					timezone: 'Europe/Zurich',
					time: '2026-05-04T00:15:00.000+02:00',
				},
				utc: { time: '2026-05-03T22:15:00.000Z' },
				requester: { name: 'Not forwarded' },
			},
		);
		const sequence = {
			...parent,
			contentPosition: 'after',
			anchorText,
			contentLines: {
				line: [
					{ kind: 'paragraph', text: '3. May' },
					{ kind: 'bullet', text: 'Lunch' },
					{ kind: 'line' },
					{ kind: 'code', text: 'x = 1\nprint(x)', language: 'python' },
				],
			},
		};
		const inserted = [
			{ id: 'date', type: 'text', markdown: '3. May' },
			{ id: 'list', type: 'text', listStyle: 'bullet', markdown: '- Lunch' },
			{ id: 'divider', type: 'line', lineStyle: 'regular' },
			{ id: 'script', type: 'code', rawCode: 'x = 1\nprint(x)', language: 'python' },
		];
		const position = { position: 'after', siblingId: 'heading' };
		step('preview styled lines', 'addContent', sequence);
		step('add styled lines', 'addContent', { ...sequence, writeContent: true });
		write(
			'POST',
			'/blocks',
			{
				blocks: [
					{ type: 'text', markdown: '3\\. May' },
					{ type: 'text', listStyle: 'bullet', markdown: 'Lunch' },
					{ type: 'line', lineStyle: 'regular' },
					{ type: 'code', rawCode: 'x = 1\nprint(x)', language: 'python' },
				],
				position,
			},
			inserted,
		);
		page([...original, ...inserted]);
		step('skip matching lines', 'addContent', { ...sequence, writeContent: true }, [
			...original,
			...inserted,
		]);
		const comment = { ...parent, anchorText, commentText: 'Check time' };
		const withComment = [
			intro,
			{
				...heading,
				metadata: { ...meta, comments: [{ id: 'one', content: 'Check time', author: 'Hidden' }] },
			},
		];
		step('preview comment', 'addComment', comment);
		step('post comment', 'addComment', { ...comment, writeComment: true });
		write('POST', '/comments', { comments: [{ blockId: 'heading', content: 'Check time' }] }, [
			{ commentId: 'one' },
		]);
		page(withComment);
		step('skip existing comment', 'addComment', { ...comment, writeComment: true }, withComment);
		const move = { ...parent, paragraph, anchorText, contentPosition: 'after' };
		step('preview move', 'moveParagraph', move);
		step('move after heading', 'moveParagraph', { ...move, writeMoveParagraph: true });
		write('PUT', '/blocks/move', { blockIds: ['plain'], position }, [{ id: 'plain' }]);
		page([heading, intro]);
		step('skip placed paragraph', 'moveParagraph', { ...move, writeMoveParagraph: true }, [
			heading,
			intro,
		]);
		step('preview deletion', 'deleteParagraph', { ...parent, paragraph });
		step('remove confirmed line', 'deleteParagraph', {
			...parent,
			paragraph,
			confirmParagraph: intro.markdown,
			writeDeleteParagraph: true,
		});
		write('DELETE', '/blocks', { blockIds: ['plain'] }, [{ id: 'plain' }]);
		page([heading]);
		step('Markdown before text', 'insert', {
			...near,
			positionType: 'beforeText',
			markdownContent: '**Map**',
		});
		write(
			'POST',
			'/blocks',
			{
				blocks: [{ type: 'text', markdown: '**Map**' }],
				position: { position: 'before', siblingId: 'heading' },
			},
			[{ id: 'new' }],
		);
		for (const entry of ['file', 'block']) {
			const side = entry === 'file' ? 'after' : 'before';
			step(
				'attach with ' + entry,
				'upload',
				{ ...near, position: side + 'Text', binaryPropertyName: 'data' },
				original,
				entry,
			);
			write('POST', '/upload', 'Map notes', [{ id: 'attachment' }], {
				position: side,
				siblingId: 'heading',
				fileName: 'map.txt',
			});
		}
	}
	return { scenarios, expected, replies };
};
