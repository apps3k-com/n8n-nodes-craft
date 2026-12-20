# n8n-nodes-craft-apps3k

Build workflows with [Craft](https://www.craft.do) in n8n. Use **Craft Documents** to work with selected documents or an entire space, and **Craft Daily Notes** for date-based notes and tasks. Both nodes support blocks, collections, search and file uploads, and can be used as AI agent tools.

This is an independent fork of [n8n-nodes-craft](https://github.com/yigitkonur/n8n-nodes-craft) by Yigit Konur. Install the package with the `-apps3k` suffix.

## Documentation / Dokumentation

[Open the guide on GitHub Pages](https://apps3k-com.github.io/n8n-nodes-craft/) or go straight to the instructions for your node.

| Language | Credential setup | Handbook | Changes |
| --- | --- | --- | --- |
| Deutsch | [Dokumente](https://apps3k-com.github.io/n8n-nodes-craft/setup/documents/?lang=de) · [Tagesnotizen](https://apps3k-com.github.io/n8n-nodes-craft/setup/daily-notes/?lang=de) | [Benutzerhandbuch](https://apps3k-com.github.io/n8n-nodes-craft/wiki/de/) | [Versionen](https://apps3k-com.github.io/n8n-nodes-craft/wiki/de/08-releases.html) |
| English | [Documents](https://apps3k-com.github.io/n8n-nodes-craft/setup/documents/?lang=en) · [Daily notes](https://apps3k-com.github.io/n8n-nodes-craft/setup/daily-notes/?lang=en) | [User handbook](https://apps3k-com.github.io/n8n-nodes-craft/wiki/en/) | [Versions](https://apps3k-com.github.io/n8n-nodes-craft/wiki/en/08-releases.html) |

## Installation

In n8n, open **Settings → Community nodes → Install** and enter `n8n-nodes-craft-apps3k`. To use the nodes as AI agent tools, enable `N8N_COMMUNITY_PACKAGES_ALLOW_TOOL_USAGE=true` on your n8n host.

## Authentication

1. Open **Connections** in Craft and create or select an API connection. Choose the documents or daily notes you want to share.
2. In n8n, create a **Craft Documents API** or **Craft Daily Notes API** credential.
3. Copy the full **API URL** and the separate **API Key** from the same connection. Enter the key alone in the protected field. The credential sends it as a Bearer token and checks `GET /connection` when you save.
4. Start with **Document → List** for documents or **Task → Get → Inbox** for daily notes. An empty list can be a valid result.

## Nodes & resources

| Resource | Craft Documents | Craft Daily Notes |
|----------|:---:|:---:|
| Document list | ✅ | — |
| Document creation, moves, Trash and folder discovery | Space connections, node v2 | — |
| Block (get, insert, update, delete, move, search) | ✅ | ✅ |
| Collection (list, schema, items CRUD) | ✅ | ✅ |
| Collection matching and saved views | Node v2 | Node v2 |
| Task get, add, update, delete | Space connections, node v2 (also document scope) | ✅ |
| Search within the connection | ✅ | ✅ |
| **File (upload)** | ✅ | ✅ |

Use document or page IDs for documents. For daily notes, enter `today`, `tomorrow`, `yesterday` or a date in `YYYY-MM-DD` format.

## Unreleased · Check a Space and work with text

These actions are in development for node version 2. Package 2.7.0 does not include them. Existing steps and credentials need no changes.

1. Connect **Manual Trigger** to either Craft node. Use **Connection → Get Info** to check `spaceName` and the Space's local `today` before choosing a destination. Sharing and write permissions still apply.
2. Select **Block → Add Content** and a shared document or an existing daily note. Use **Add Line** for a heading, text and a checklist item. Choose a position or search for a heading under **Selected Text**. Run with **Write Changes** off to check the plan.
3. **Add Comment** previews a message on a line. Posting can notify people. **Move Paragraph** keeps the paragraph on the same page. **Delete Paragraph** requires the exact text of an uncommented, standalone paragraph. Save with a single input item when nobody else is editing the page.

In **Block → Insert**, **File → Upload** and **Block → Upload File**, you can now choose **Before Selected Text** or **After Selected Text**. These operations still write immediately. Read the [English examples](docs/wiki/en/07-development.md) or [German examples](docs/wiki/de/07-development.md) before trying the new options.

## New in 2.7.0 · Plan a folder or a table

Use node version 2 and package 2.7.0 or later. Start with **Manual Trigger**, leave **Write Changes** off and run the step. Check `preview`, the destination and the planned names before saving with one input item.

- In **Craft Documents**, choose **Connection Scope → All Documents (Space)**. Use **Folder → Create** to add a top-level folder or choose a parent by name. **Move** shows both paths. **Delete Empty Folder** requires the full path from the preview and a fresh check for documents and subfolders. Only delete when nobody else is using the folder.
- In either node, select **Collection → Create Collection**. Choose a document or an existing daily note and a position. Name the table and title column. **Add Column** offers ten types, including number, date, checkbox and single or multiple choice. Enter choices on separate lines. You can add up to 20 columns besides the title. A matching table name on the same page stops the step.
- Use **Collection → Sync Items** with a checkbox or multiple choices. Enter `Yes` or `No`. Put each choice on a separate line in the same spreadsheet cell or pass a list of option names from a previous step. The preview ignores the order of the choices. Empty cells preserve existing values.

Try the four new manual examples in [English](https://apps3k-com.github.io/n8n-nodes-craft/wiki/en/07-development.html) or [German](https://apps3k-com.github.io/n8n-nodes-craft/wiki/de/07-development.html). Existing workflows and connections need no changes.

## AI tools

Check **Settings → Community nodes** for your package version. In 2.7.0 the n8n workflow builder can look up 39 Craft Documents actions and 28 Craft Daily Notes actions in node version 2. The unreleased changes above bring these counts to 44 and 33. The same descriptions are available for the AI agent tools. Version 1 keeps its original actions and string IDs. Existing workflows and credentials need no changes.

Try a [project preview](https://apps3k-com.github.io/n8n-nodes-craft/wiki/en/06-troubleshooting.html) with **All Documents (Space)** and **Write Changes** off. The list of actions does not grant access to more documents.

## New in 2.6.0 for node version 2

Add a new Craft node to try these actions. Saved version-1 nodes keep their original controls.

Start with **Manual Trigger**, select one connection and leave **Write Changes** off. Run **Execute step** to inspect the result. Enable the switch only when you want to save.

| What you want to do | Choose | First check |
| --- | --- | --- |
| Start a project with an introduction or up to 20 tasks | **Craft Documents → Document → Create Project** with **All Documents (Space)** | Choose an unused title and check the destination and dates. |
| Bring back a deleted document | **Craft Documents → Document → Restore From Trash** with **All Documents (Space)** | Search by title and check the last change and destination. |
| Compare spreadsheet rows with Craft | **Collection → Sync Items** in either node | Use **Show Column Names**, then paste headings and rows. Review the counts and each changed cell. |
| Correct a plain paragraph by its words | **Block → Edit Paragraph** in either node | Pick a document or existing daily note. Compare the original with the new line and check the position. |

The initial write limit for **Sync Items** is 10 changes per run. You can compare up to 50 rows at once. Empty cells preserve existing values. A second run with identical data skips the write. Writes can complete in stages. After an interruption check Craft before running the step again. Saved workflows keep their existing controls. The [English](https://apps3k-com.github.io/n8n-nodes-craft/wiki/en/07-development.html) and [German](https://apps3k-com.github.io/n8n-nodes-craft/wiki/de/07-development.html) guides provide four new examples with **Write Changes** off.

## New in 2.5.0 for node version 2

- Paste a Craft app or editor link into a document picker, or use **Document → Find by Link** to pass the returned ID to another step. Public share links and links to individual blocks are unsupported.
- **Document → List** in a Space offers **Date Filters** and **Hide Trash**. Both are optional.
- **Task → Add** and **Task → Update** support **Fixed Schedule** and **After Completion**. Use **Clear Dates** to remove individual dates. Reminders are off for new rules until enabled.
- **Collection → Add or Update Item** previews a match by title, text or number. Review the differences and optionally enable **Write Changes**. Use one input at a time and avoid concurrent writes to the same key.
- Use **Collection → List Views** to see saved layouts, create a table, gallery or Kanban board, rename it or choose the active view. **Delete View** requires confirmation and only removes an inactive layout.
- Import one of the three starter workflows from the [English](https://apps3k-com.github.io/n8n-nodes-craft/wiki/en/07-development.html) or [German](https://apps3k-com.github.io/n8n-nodes-craft/wiki/de/07-development.html) guide. They start manually with writes disabled. Select your connection after importing.

## Choose by name in node version 2

Saved version-1 nodes retain their string IDs. New version-2 nodes offer searchable **From List** and **By ID** modes for documents and collections. Expressions remain available. Lists page locally over the resources returned by Craft, which does not document server pagination.

For **Craft Documents**, set **Connection Scope** to match the connection created in Craft. **Selected Documents** is the default. **All Documents (Space)** enables folder discovery, document creation/moving/trashing, and Space tasks. Selecting Space does not grant permissions to a Selected Documents API URL.

To create a document, choose **Document → Create**, enter a title, then select Unsorted, Templates, or a named folder. **Move** accepts a document and destination. **Delete** moves it to Craft's Trash. Use Move with a known trashed document ID to restore it. Folder paths distinguish nested folders. Folder creation/deletion is not included.

> **Since 2.4.2** · The Space document picker hides trashed entries. **Document → List → All Locations** can still include Trash. Check the destination before writing.

## Working with tasks

**Craft Daily Notes** retains its existing task operations. **Craft Documents → All Documents (Space) → Task** adds Get, Add, Update, and Delete across the Space. Get filters by Active, Upcoming, Inbox, Logbook, or a named document. Update/Delete let you select the task by its content or supply its ID.

**Since 2.4.2** · Choose **All** to also find undated tasks in Space documents. Daily Notes sends the corrected state for **Canceled** in new and saved workflows.

Add a task with readable content and choose Inbox, Daily Note (date), or Document as its location. Update can change content, To Do/Done/Canceled state, schedule, deadline, and location. Dates use Craft's documented date strings. Leave optional update fields empty to keep their values. The Space node changes one task or document per input item. Supply multiple input items for a batch. Delete removes the selected task, so use a dedicated test connection when testing writes.

## Working with collections

Collections are structured tables inside Craft. For **Add Items** and **Update Items**, pick a collection and its columns load automatically as typed fields for text, numbers, dates and choices from the collection’s schema.

To set a **relation** (a link to items in another collection), use the **Relations** section. Choose the relation field, then pick one or more target items from the dropdown. For **Update Items**, version 2 offers **Item Selection → Select Item** to pick a row by name. **Map Item ID** remains the default for existing automation and expressions.

Both documented `select` fields with text options and older `singleSelect` object options are recognized. API/authentication errors are shown instead of silently returning an empty picker. Related-item names come from the target collection's title field.

**Since 2.4.1** Add Items and Update Items omit `allowNewSelectOptions` unless explicitly enabled. For [collection item deletion](https://apps3k-com.github.io/n8n-nodes-craft/wiki/en/04-collections.html) and [block deletion or movement](https://apps3k-com.github.io/n8n-nodes-craft/wiki/en/05-blocks-files.html), supply a single ID, a comma-separated list or a JSON array of ID strings. An invalid list stops the request for that input item.

## Uploading files

1. Provide binary data from a previous step. Choose **File → Upload** or **Block → Upload File**. Set **Input Binary Field** to the incoming binary field name, usually `data`.
2. For **Start** or **End**, choose a document or a daily note date. For **Before** or **After**, enter the **Sibling Block ID**.
3. Optionally enter **File Name**, including the extension. Each input item uploads one file and returns `blockId`, `assetUrl` and `fileName`. Craft marks this endpoint as experimental.

**Since 2.4.2** · Craft file attachments receive the custom or original file name. Plain text files use binary transfer. Images and videos retain their media type. In 2.4.1 the override affects only n8n output. Block insertion and moves also use a single destination for each position.

## Troubleshooting

- If the connection test fails, verify the connection URL, matching key and access scope. If only a URL field appears, check for overlapping Craft packages.
- Re-select documents and collections after changing credentials. Confirm that the connection can read each collection and its related tables.
- If an update seems missing in queue mode, make sure all workers and the main service load the same package version.

[More troubleshooting steps](https://apps3k-com.github.io/n8n-nodes-craft/wiki/en/06-troubleshooting.html) · [Fehlerbehebung](https://apps3k-com.github.io/n8n-nodes-craft/wiki/de/06-troubleshooting.html)

## Coverage and development

Cross-document search returns up to 20 relevance-ranked matches. **Since 2.4.2** · Enable **Include Matching Blocks** to get complete blocks. In a space, **Exclude** filters the returned results after this limit. In 2.4.1 use **Include** with the desired document IDs instead, both in search and when listing collections.

See the [API coverage matrix](docs/CONNECT_API_COVERAGE.md), [implementation plan](docs/MODERNIZATION_PLAN.md), and [validation evidence](docs/VALIDATION.md) for supported scopes and remaining limits.

Run `npm test`, `npm run lint`, `npm run build`, and `npm run check:docstrings`. The docstring gate measures JSDoc on named production TypeScript callables (excluding tests and inline callbacks), with a minimum of 80%.

## License

[MIT](LICENSE.md) — see [CHANGELOG.md](CHANGELOG.md) for release history.
