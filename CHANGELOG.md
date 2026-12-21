# Changelog

See [Versions and updates](https://apps3k-com.github.io/n8n-nodes-craft/wiki/en/08-releases.html) or [Versionen und Updates](https://apps3k-com.github.io/n8n-nodes-craft/wiki/de/08-releases.html) for a summary of changes.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.8.0] - 2026-12-21

### Added

- Both nodes now offer **Connection → Get Info** in node version 2. Check the Space name, local date, time zone and clocks without reading a document.
- Preview a sequence of up to 20 lines in **Block → Add Content**. Choose headings, paragraphs, lists, checklists, callouts, dividers or code without writing Markdown. A matching sequence at the chosen position is skipped.
- Select text to preview and post a comment. Move a plain paragraph within the page or confirm the exact text to delete it. These actions and **Add Content** start with **Write Changes** off. Five new manual examples demonstrate the checks and previews.
- Place Markdown and attachments before or after a selected text line in either node. Existing **Insert** and **Upload** actions still write immediately. Existing IDs, workflows and credentials need no migration.

## [2.7.0] - 2026-12-20

### Added

- **Craft Documents → Folder** with **All Documents (Space)** can create and move folders by name and path. **Delete Empty Folder** requires an exact path confirmation and checks for documents and subfolders again before deleting.
- **Collection → Create Collection** in both nodes builds a new table in a document or an existing daily note. Name the title column, add up to 20 extra columns and enter choices one per line.
- **Sync Items** also compares checkboxes and multiple choices. Type Yes or No, or copy a cell with one option per line. A different order alone no longer triggers a write. Empty cells keep the saved values.
- Four manual examples preview a folder, a document table, a daily note table and a two-row comparison. Each new node version 2 action starts with **Write Changes** off. Use one input item to save. Existing workflows and credentials need no changes.

### Fixed

- Document checks and collection comparisons stop if Craft signals that more results remain. Refresh the selection and run a preview before saving.

## [2.6.1] - 2026-12-19

### Fixed

- n8n AI tools now receive all actions and the correct fields for the requested Craft node version. Version 2 includes **Create Project**, **Restore From Trash**, **Sync Items** and **Edit Paragraph**. Version 1 keeps its original actions and string IDs. Existing workflows and credentials need no changes.

## [2.6.0] - 2026-12-19

### Added

- **Document → Create Project** starts a Space document with an introduction, up to 20 tasks with optional dates, or both. An existing active title stops the action.
- **Document → Restore From Trash** finds a deleted Space document by name. Choose a destination and check the preview before moving it.
- **Collection → Sync Items** compares up to 50 spreadsheet rows or a list from a previous step. Both nodes support a decimal point or comma, show changes per row and preserve blank cells. The default limit allows 10 changes.
- **Block → Edit Paragraph** in both nodes finds plain text by words and position. Review the old and new lines before saving. Choose the paragraph again if the text changed in the meantime.
- Four new manual examples demonstrate these node version 2 actions. Each starts with **Write Changes** off. Existing workflows need no changes.

### Fixed

- The Space folder picker skips Craft's built-in Daily Notes location. Select a regular folder when choosing where to put a document.

## [2.5.0] - 2026-12-18

### Added

- Find a document by pasting a Craft app or web editor link into a document picker or **Document → Find by Link**. The result uses the connected document's actual ID.
- Narrow a Space document list by creation, modification or daily note dates. Turn on **Hide Trash** to omit deleted documents.
- Set fixed or completion-based task schedules and optional reminder times in both nodes. **Clear Dates** removes individual dates and **Stop Repeating** ends a schedule without deleting the task.
- **Collection → Add or Update Item** previews a row by title, text or number in both nodes. Enable **Write Changes** to create or update one row. Matching multiple rows stops the operation and repeated values skip the write.
- Both nodes can list, create, rename, activate and remove collection views. Choose a table, gallery or Kanban board. Deletion requires confirmation and protects the active and last view. Existing row operations are unchanged.
- The English and German guides now include three manual workflow downloads for reading the task inbox, opening a document by link and previewing a row change. All three start without saved credentials or enabled writes.

### Changed

- Version 2 checks task dates before sending a request. Use a valid calendar date, `today`, `tomorrow` or `yesterday`. Existing tasks retain their dates and repeat settings unless you explicitly change them.

## [2.4.2] - 2026-12-18

### Fixed

- The Space document picker removes trashed documents even if Craft omits the deletion flag. Explicit document listing still supports Trash.
- Search and collection listing apply document exclusions to Space results locally. Craft's search limit applies before this filter. Selected Documents keeps the server-side filter.
- Block insertion and moves send one destination. Choosing Before or After uses only the reference block.
- Daily Notes sends `canceled` to Craft for both new and saved cancellation choices.
- Uploads send the requested or original attachment name to Craft. Plain text files use binary transfer to avoid timeouts. Images and videos retain their original media types.

### Added

- Choose **All** when reading or selecting tasks in a space, including tasks without a date.
- Choose **Include Matching Blocks** to receive full blocks in searches.

### Changed

- The package homepage, node help and credential setup links use [GitHub Pages](https://apps3k-com.github.io/n8n-nodes-craft/) with dedicated German and English guides for each connection.

## [2.4.1] - 2026-12-17

### Fixed

- Both nodes now handle single IDs, expressions, comma-separated IDs and JSON lists for block deletion and moves and collection item deletion. The same fix covers Daily Notes task deletion and document filters in Craft Documents. Empty or malformed target lists stop the write before it reaches Craft.
- Collection Add Items and Update Items now omit `allowNewSelectOptions` unless enabled, avoiding errors on connections that reject the key when disabled.

## [2.4.0] - 2026-09-11

### Added

- Structured German and English Craft handbooks with eight matching chapters, language navigation and versioned Markdown counterparts.
- Node version 2 with searchable document/collection selectors and explicit direct-ID mode, while keeping version 1 available for saved workflows.
- Explicit Space connection scope with document create/move/trash, folder discovery, and task get/add/update/delete, including document-scoped tasks.
- Named task/folder selection, local picker pagination, version compatibility checks, and a repeatable JSDoc coverage gate.

### Changed

- Public documentation is available in matching German and English Craft handbooks with user-focused examples and troubleshooting.
- Separated public user documentation and release notes from internal operational documentation.

### Fixed

- Collection mapping recognizes documented `select` schemas with string options and retains older `singleSelect` object options.
- Schema and selection errors surface in the editor; relation labels use the target collection's schema.
- Version-2 block insertion sends mutually exclusive parent/sibling positions; Space block search uses its documented `blockId` query key.

## [2.3.1] - 2026-05-31

### Fixed

- **Node & credential help links** now resolve. The codex `node` field still referenced the upstream package name (`n8n-nodes-craft.*`), so n8n never bound the documentation metadata to these nodes and the in-editor help links pointed nowhere. Corrected to `n8n-nodes-craft-apps3k.*`, and pointed `primaryDocumentation`, `credentialDocumentation`, and both credentials' `documentationUrl` at the user guide available at that time.

## [2.3.0] - 2026-05-30

### Added

- **File upload — File Name** option. The upload operation accepts an optional **File Name** (defaults to the uploaded file's original name) and returns it in the node output as `fileName`. Craft's API does not store file names on uploaded blocks, so this surfaces the name for downstream nodes only.

## [2.2.1] - 2026-05-30

### Fixed

- **File upload** now reliably targets the `/upload` endpoint. The File resource's single (default) operation was not persisted by n8n, so the operation-level route was skipped and the request went to the API base URL — which 307-redirected to an HTML handler and returned `500 "Only HTML requests are supported here"`. The upload route + binary `preSend` now live on the **File resource** itself, so they apply whether or not the operation is explicitly selected. (The Block → Upload File path was unaffected.)

## [2.2.0] - 2026-05-30

### Added

- **File upload** — upload images, videos, and documents into Craft via a new **File → Upload** operation (also available as **Block → Upload File**), in both nodes. Provide the file as binary input; choose position and target (page/date/sibling). Returns `blockId` and `assetUrl`.
- **User guide** — the README is now a usage guide covering setup, both nodes, collection field mapping, and uploads.

## [2.1.0] - 2026-05-30

### Added

- **Schema-driven field mapping for collection items** — *Add Items* and *Update Items* now use a typed Resource Mapper instead of raw JSON. Pick a collection and its fields render as native inputs (text, number, date picker, and select dropdowns populated from the collection's schema), in both the Craft Documents and Craft Daily Notes nodes.
- **Relation picker** — link items to related collections via a multi-select that lists the target collection's items by name (resolved from each relation's `targetCollectionId`).

### Changed

- Collection *Add/Update Items* now map one collection item per input item (n8n standard for data nodes); feed multiple input items to write multiple rows.

### Fixed

- *Update Items* now fails fast with a clear error when an Item ID is missing, instead of an opaque API rejection.

## [2.0.0] - 2025-12-30

### 🎉 Highlights

**Major release with 40+ improvements, 100% API coverage, and 500+ ready-to-use workflows!**

- 📋 **Document Dropdowns** — Select documents visually instead of copying IDs
- 🧱 **Structured Block Insert** — Full control over block types (text, code, image, divider)
- 🔍 **Regex Search** — RE2-compatible pattern matching across all documents
- 📊 **Schema-Aware Collections** — Dynamic property fields based on collection schema
- 📦 **500+ Workflows** — [Production-ready workflows](https://github.com/yigitkonur/craft-n8n-workflows) ported from ClickUp, Airtable, Monday.com, Grist, NocoDB & Baserow

### ⚠️ Breaking Changes

| Change | Migration |
|:---|:---|
| Block search `beforeBlockCount`/`afterBlockCount` now default to `5` (was `0`) | Set explicitly to `0` if you need no context blocks |
| `listStyle: 'todo'` renamed to `'task'` | Update hardcoded values to use `task` |
| Collection `properties` field restructured | Workflows using raw JSON may need adjustment for new dynamic fields |

### Added

- **Document Selector Dropdowns** for all block operations — no more manual ID entry
- **Structured Block Insert Mode** with full type control:
  - Text blocks: markdown, textStyle, listStyle, font, indentation, color
  - Page/Card blocks: title, textStyle, cardLayout
  - Code blocks: content, language
  - Image blocks: URL, altText
  - Divider blocks
- **Regex Search Support** with `regexps` parameter (RE2-compatible patterns)
- **Get Single Collection Item** operation — retrieve by ID without fetching entire collection
- **Dynamic Collection Properties** — auto-loads schema, shows correct input types
- **Native Date Pickers** with relative date support (`today`, `tomorrow`, `+3 days`)
- **`fetchMetadata` Parameter** — include `lastModifiedAt` and `createdAt` in document list
- **`allowNewSelectOptions`** — automatically add new select values to collection schema
- **Simplify Output Toggle** — flatten nested response structures on all GET operations
- **Resource Locator for Block IDs** — browse, search, or enter block IDs
- **Block Update Properties**: font, indentationLevel, color, textAlignment, cardLayout
- **Task Block Properties**: taskInfo.state, taskInfo.scheduleDate, taskInfo.deadlineDate
- **Enhanced AI Tool Descriptions** — better `usableAsTool` support with structured parameters
- **Shared Module Architecture** — 40% code reduction, consistent error handling
- **PostReceive Hooks** — consistent response processing across all operations
- **TypeScript Strict Mode** — strict null checks, explicit return types
- **Comprehensive Error Messages** with troubleshooting guidance

### Changed

- `beforeBlockCount` default: `0` → `5` (users expect search results with context)
- `afterBlockCount` default: `0` → `5`
- `listStyle` value: `todo` → `task` (matches API spec)
- Block ID inputs now use resource locator with multiple input modes
- Date inputs now use native date picker
- Collection properties use dynamic fields instead of raw JSON
- Error messages now user-friendly with context and troubleshooting tips
- Shared code consolidated to `shared/` directory

### Fixed

- `listStyle: 'todo'` not matching API specification
- Empty search context by default (now returns 5 blocks before/after)
- Collection property JSON parse errors not reported clearly
- Date timezone interpretation issues
- Empty responses returning `undefined` instead of `[]`
- Inconsistent error handling across operations

### Technical

- New directory structure with `nodes/shared/` for reusable modules
- `transport.ts` — API request factory
- `blockDefinitions.ts` — Reusable block property definitions
- `pagination.ts` — Pagination helpers
- `parseHelpers.ts` — ID array parsing, JSON parsing
- `types.ts` — Shared TypeScript interfaces

### Statistics

| Metric | v1.x | v2.0 | Change |
|:---|:---:|:---:|:---:|
| Operations | 23 | 28 | +5 |
| Parameters | 67 | 94 | +27 |
| Shared Code | 0% | 35% | +35% |
| API Coverage | ~70% | 100% | +30% |

---

## [1.0.17] - 2025-11-29

### Changed

- **MAJOR SIMPLIFICATION**: Let Craft API do the markdown parsing!
  - Send markdown as single text block → API automatically splits into proper blocks
  - Headers → h1/h2/h3/h4 blocks
  - Code fences → code blocks with language detection
  - Paragraphs → text blocks
  - Lists → properly formatted list blocks
  - Removed all client-side block building logic (no more `rawCode: undefined` errors!)

### Removed

- Removed `blockBuilder.ts` dependency from insert operation
- Removed "Content Mode" selector (no longer needed)
- Removed "Processing Options" (API handles everything)
- Simplified UI to just: Markdown Content + Target Date + Position

## [1.0.16] - 2025-11-29

### Fixed

- **Critical**: Fixed `rawCode: undefined` error when inserting code blocks
  - Added defensive line ending normalization (CRLF → LF)
  - Added `sanitizeBlock()` validation pass to ensure all blocks are valid
  - Code blocks now guaranteed to have `rawCode` as string (never undefined)
  - Text blocks now guaranteed to have valid `textStyle` from API allowed values
  - Empty/invalid blocks are filtered out before API request

### Changed

- `createCodeBlock()` function now more robust with multiple fallback strategies
- Added explicit block validation before returning from `buildBlocksFromMarkdown()`

## [1.0.15] - 2025-11-29

### Fixed

- **Critical**: Complete rewrite of Insert operation to fix n8n frontend crash
  - Replaced `fixedCollection` position field with simple direct properties
  - Frontend no longer crashes with "Cannot read properties of undefined (reading 'positionValues')"
  - All parameters now have proper try-catch wrappers with defaults

### Changed

- **Simplified Insert UI**: Position is now configured with simple dropdowns instead of nested collection
  - `Target Date`: Which daily note to insert into (default: today)
  - `Insert Position`: End, Start, Before Block, After Block (default: end)
  - `Reference Block ID`: Only shown when using Before/After

### Removed

- Removed non-working "Raw Markdown (API Native)" mode - API doesn't support text/markdown content-type
- Simplified to two content modes: Markdown (smart splitting) and Block Array (JSON)

## [1.0.14] - 2025-11-29

### Fixed

- **Critical**: "Cannot read properties of undefined (reading 'positionValues')" error
  - Added null-safe access (`?.` and `??`) to position parameter extraction
  - Added try-catch wrapper around getNodeParameter for position
  - Position now gracefully defaults to `{position: 'end', date: 'today'}` in all error cases

## [1.0.13] - 2025-11-29

### Fixed

- **Critical**: "Could not get parameter" error when using Insert operation
  - Position field now has proper defaults (`end` position, `today` date) - no need to click "Add Position"
  - Added fallback values for all getNodeParameter calls to prevent parameter resolution errors
  - Added `required: true` to markdown content fields for clearer validation errors

## [1.0.12] - 2025-11-29

### Added

- **Raw Markdown (API Native)** content mode for block insert
  - Sends markdown directly to API using `Content-Type: text/markdown`
  - Position passed as query parameter - simplest approach, API handles parsing
  - Now the default content mode for easier usage

### Fixed

- **Critical**: Code blocks now sent as `type: "code"` with `rawCode` property
  - Previous: sent as `type: "text"` with markdown containing ``` syntax
  - API requires proper code block structure with `rawCode` field
  - Language hints (e.g., \`\`\`javascript) are extracted and sent as `language` property

### Changed

- Renamed content modes for clarity:
  - "Raw Markdown (API Native)" - new default, simplest option
  - "Smart Markdown (Block Split)" - client-side processing with header detection
  - "Block Array (Advanced)" - for full control over block properties

### Removed

- Removed unused `maxBlockSize` option from block processing (was defined but never implemented)

## [1.0.11] - 2025-11-29

### Fixed

- **Critical**: API REQUIRES `textStyle` on all text blocks - cannot be omitted!
  - Previous versions omitted `textStyle` for non-headers → validation failure
  - Now ALL blocks get explicit `textStyle: 'body'` (headers get h1/h2/h3/h4)
  - Code blocks also get `textStyle: 'body'` - API auto-detects code from ``` syntax
  - Renamed `createPlainTextBlock()` → `createBodyTextBlock()` for clarity

## [1.0.10] - 2025-11-29

### Added

- **Fail-Safe Error Handling**: Block builder now never throws - always produces valid output
  - If code block extraction fails → send whole content as plain text
  - If paragraph splitting fails → send whole segment as plain text
  - If any segment processing fails → send that segment as plain text
  - Ultimate fallback: any error → send entire markdown as single plain text block
  - Plain text blocks have no `textStyle` - API uses sensible defaults

### Changed

- `detectTextStyle()` now returns `undefined` for non-headers (let API decide)
- Added `createPlainTextBlock()` helper for consistent fail-safe blocks

## [1.0.9] - 2025-11-29

### Fixed

- **Critical**: Code blocks with internal blank lines no longer cause 400 validation errors
  - Root cause: `splitByParagraphs()` was splitting code blocks at blank lines, creating invalid fragments.
  - Fix: Extract code blocks BEFORE paragraph splitting using regex `/```[\s\S]*?```/g`
  - Code blocks are now preserved as single units and sent without textStyle (API auto-detects)
  - This preserves blank lines inside Markdown code blocks.

    ````markdown
    ```other
    line 1

    line 2
    ```
    ````

## [1.0.8] - 2025-11-29

### Changed

- **Codebase Cleanup**: Removed unused code and streamlined transport layer
  - Removed unused `craftApiRequestWithAccept` function (52 lines)
  - Simplified `craftApiRequest` to only what's needed for loadOptions
  - Removed `.DS_Store` and other OS artifacts
  - Removed `AGENTS.md` from git tracking (still in .gitignore)
  - Total source: 2041 lines across 25 files

## [1.0.7] - 2025-11-29

### Fixed

- **Block Update Partial Updates**: Added "Don't Change" option for textStyle and listStyle
  - Users can now explicitly set blocks to `body` or `none` without issues
  - Default is now "Don't Change" to support true partial updates
  - Only non-empty values are sent to API (matches task state pattern)

### Changed

- Updated `API_VALUE_REFERENCE.md` to document partial update patterns

## [1.0.6] - 2025-11-29

### Fixed

- **Block Update**: Fixed textStyle options to match valid API values
  - Removed invalid: `code`, `subtitle`, `title`
  - Added missing: `caption`, `card`, `h4`, `page`
- **Heading Detection**: `####` markdown now correctly maps to `h4` (was incorrectly mapped to `h3`)

### Added

- `API_VALUE_REFERENCE.md` - Complete reference of valid API values to prevent future issues

## [1.0.5] - 2025-11-29

### Fixed

- **Critical**: Block insert now works with code blocks (triple backticks)
- Root cause: `textStyle: 'code'` was being sent but is NOT a valid API value
- Valid textStyle values are: `card`, `page`, `h1`, `h2`, `h3`, `h4`, `caption`, `body`
- The API auto-detects code blocks from the ``` markdown syntax
- Updated `blockBuilder.ts` to not set textStyle for code blocks

## [1.0.4] - 2025-11-29

### Fixed

- **Critical**: Credential test now uses `/tasks?scope=active` instead of `/blocks?date=today`
- The previous test failed with 404 when no daily note exists for today's date, incorrectly reporting "Couldn't connect"
- The new test endpoint always returns 200 OK even with empty results

## [1.0.3] - 2025-11-29

### Fixed

- **Critical**: Task Update operation now supports true partial updates - State field defaults to "Don't Change" to prevent accidentally resetting completed/cancelled tasks back to "To Do"
- Verified all API endpoints match official Craft Daily Notes API documentation

## [1.0.2] - 2025-11-29

### Fixed

- Minor code quality improvements for n8n community standards compliance
- Alphabetized field ordering in Task Add operation per n8n linting rules
- Added conditional display for Location Date field (only shown when Location Type is Daily Note)

## [1.0.1] - 2025-11-29

### Fixed

- Initial compliance improvements

## [1.0.0] - 2025-11-29

### Added

- **Block Resource**: Get, Insert, Update, Delete, Move, Search in Document operations
- **Task Resource**: Get, Add, Update, Delete operations  
- **Collection Resource**: List, Get Schema, Get Items, Add Items, Update Items, Delete Items operations
- **Search Resource**: Search Across Daily Notes with relevance ranking
- **Smart Block Builder**: Automatically splits large markdown content into optimal blocks using preSend hooks
- **Dynamic Collection Dropdown**: Searchable dropdown for collection selection via loadOptions
- **Relative Date Support**: Use `today`, `tomorrow`, `yesterday`, or ISO format throughout
- **AI Tool Support**: Node can be used as an AI agent tool (`usableAsTool: true`)

### Technical

- Fully declarative node architecture with preSend hooks for complex operations
- TypeScript with strict mode enabled
- Full n8n community node standards compliance
- MIT licensed for n8n Cloud compatibility
