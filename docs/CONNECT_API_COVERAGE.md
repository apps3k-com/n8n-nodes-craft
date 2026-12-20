# Craft Connect API coverage

## Unreleased · Guided content in node version 2

- **Connection → Get Info** reads `GET /connection` and returns the Space name, time zone, local date and two clocks. It omits requester details and URL templates. It does not test write permission.
- **Block → Add Content** builds an ordered `POST /blocks` from up to 20 lines. It escapes literal text, sets explicit Craft styles and verifies the returned order and content. This is a node limit. The older **Insert** operation still parses Markdown.
- **Add Comment** uses the experimental `POST /comments` on a top-level text block. Both a single `commentId` and the observed one-entry `items` envelope are supported. `GET /blocks` with metadata confirms the ID and content. Identical comments on the same block are skipped. Editing and removing comments are outside this action.
- **Move Paragraph** uses `PUT /blocks/move` on the same page. **Delete Paragraph** sends one ID to `DELETE /blocks` after checking the exact text, comments and indentation. The node checks the order again after each change. These checks do not lock the page against concurrent edits.
- Guided actions and text-relative `POST /upload` and Markdown placement use the page, block and revision returned by the text selector. The new placement options translate into the existing `position` and `siblingId` fields. Both legacy upload entry points still write immediately. Text and paragraph searches use local pagination over top-level results.

## 2.7.0 · Node version 2

- The [Space API](https://connect.craft.do/api-docs/space) supplies `GET /folders` for previews and readback. **Create** sends a single entry with `name` and optional `parentFolderId` to `POST /folders`. **Move** sends one ID and a nested destination object to `PUT /folders/move`. Selecting the current parent skips the write.
- **Delete Empty Folder** accepts one exact path. It checks the folder count, child list, `GET /documents?folderId=…` and a fresh tree before `DELETE /folders`. It checks the returned ID and reads the tree again. This is a client-side check. There is no lock between checking and deleting. The node does not offer a recursive delete or rely on where Craft might move remaining content.
- **Create Collection** supports [selected documents](https://connect.craft.do/api-docs/documents/), Space documents and [daily notes](https://connect.craft.do/api-docs/daily-notes/). It reads `GET /blocks` at depth 1, checks for a same-name table at the top level and sends `POST /collections` with `schema` and `position`. The position uses the resolved page ID and `start` or `end`. After saving, the node checks `GET /collections/{collectionId}/schema?format=schema` and reads the page again.
- The form accepts a title column and up to 20 additional columns. The supported types are `text`, `number`, `date`, `url`, `email`, `phone`, `boolean`, `blockLink`, `singleSelect` and `multiSelect`. The form does not create relations or replace an existing schema.
- **Sync Items** also accepts `boolean` and `multiSelect` properties. It sends real booleans and arrays of existing option names. Comparing multiple choices ignores order, including when Craft returns the names in schema order. Empty cells and empty lists do not clear values.
- Each action previews by default. Saving requires one incoming item. Names and locations can change between runs. Confirm an uncertain result in Craft before trying again.

## Added in 2.6.0 for node version 2

- **Create Project** and **Restore From Trash** need [Space access](https://connect.craft.do/api-docs/space). They read `GET /documents` and check Trash by ID. A folder selection is checked against `GET /folders`. Project creation uses `POST /documents`, then the returned ID for optional `POST /tasks` and `POST /blocks` at the start of the document. The form allows up to 20 dated or undated tasks. Active documents with the same title block creation across the Space.
- Restoring a document uses `PUT /documents/move` and checks the ID in Trash and at the chosen destination. Daily notes cannot be restored by this operation. The original folder is not inferred.
- **Sync Items** uses the collection schema and a complete list of rows at `maxDepth=0` for the connected scope. It compares title, text or numeric keys and supports title, text, number and existing single-select values. It accepts 50 rows and 100,000 characters at most. A save can issue one PUT for changed rows and one POST for additions, followed by a fresh GET. It never issues DELETE. **Show Column Names** only reads the schema.
- **Edit Paragraph** uses `GET /blocks` with `maxDepth=1`, `fetchMetadata=true` and either a document ID or a daily note date. The selection identifies the page, block and last change time. Only plain text blocks with a usable timestamp are offered. The node checks the selection, sends only that ID and one Markdown line via `PUT /blocks` and reads the parent again. The timestamp is checked locally. Craft can still receive a concurrent edit after that check.
- Each operation defaults to preview and requires a single input for writes. Saving checks the latest data. Preview results do not lock the target. Avoid concurrent writers. If a later request fails, inspect the changes already made in Craft before retrying.

## Added in 2.5.0

- **Find by Link** and picker searches compare the space and document tokens of Craft app and web editor links with `clickableLink` from `GET /documents?fetchMetadata=true`. No request goes to the pasted URL. Space lookups subtract Trash. The result contains the API document ID.
- Space document lists support the six inclusive date filters for creation, modification and daily notes. **Hide Trash** adds a second read. Existing lists keep their default response.
- Both task-capable connections support fixed and completion-based `repeat` on add and update, an optional same-day reminder, and explicit removal of a rule or individual task dates. A new rule sends the reminder setting explicitly. The date fields accept ISO dates and Craft's three relative day names.
- **Add or Update Item** reads `GET /collections/{collectionId}/items?maxDepth=0` and the schema. It compares title, text or numeric values locally. Saving is opt-in. A single input can create one row with POST or change only mapped differences with PUT. Duplicate matches stop the operation. Separate requests cannot guarantee uniqueness across concurrent runs.
- **Collection views** use GET and POST on `/collections/{collectionId}/views`, PUT and DELETE on `/collections/{collectionId}/views/{viewId}`, and PUT on `/collections/{collectionId}/active-view`. Version 2 creates a table, gallery or Kanban layout with one optional sort rule and a required group for Kanban. Updates currently rename a view. Advanced filters, visibility, calculations and detailed layout settings stay in Craft. **Get Items** continues to read the collection independently of its active layout.

## Changes in 2.4.2

The [implementation notes](#implementation-outcome-in-this-branch) describe
the node version 2 baseline. The changes below are included in 2.4.2.

- In a space, document pickers subtract IDs returned by `GET /documents?location=trash`
  before searching or paging. The explicit document list keeps its original scope.
- Space tasks support `scope=all` in Get and in the Update and Delete pickers.
  Daily Notes keeps its own scopes. Updates normalize the saved spelling
  `cancelled` to Craft's `canceled`.
- Both nodes can ask for `fetchBlocks` when searching. Including documents uses
  `documentIds`. Selected Documents also supports `documentFilterMode=exclude`.
  For Space exclusions the node removes both query fields and filters returned
  items by `documentId` before passing them on. Search ranking and the result
  limit apply before local filtering. The same exclusion applies to collection lists.
- Inserts and moves use one of `pageId`, `date` or `siblingId`. For uploads,
  `fileName` names file attachments. Plain text uses a binary transfer to
  avoid request timeouts. Images and videos keep their media types.

The original September 2026 audit below describes the starting point before
Space support. Its coverage matrix is historical.

## Sources

- [Craft API documentation index](https://connect.craft.do/api-docs)
- [Space API](https://connect.craft.do/api-docs/space)
- [Selected Documents API](https://connect.craft.do/api-docs/documents/)
- [Daily Notes and Tasks API](https://connect.craft.do/api-docs/daily-notes/)

The three API pages are distinct connection scopes. The selected-documents API
is not a full-space document-management API. The Space API adds folders and
document lifecycle operations. This audit does not infer that the latter should
be exposed by the selected-documents node without an explicit connection-mode
decision.

## Original coverage matrix from September 2026

| API area | Current documented contract | Repository coverage | Assessment |
|---|---|---|---|
| Blocks | `GET/POST/PUT/DELETE /blocks`; `PUT /blocks/move`. Structured requests use `blocks`, `blockIds`, and `position`. Position is `pageId` or `siblingId` for selected documents; Space/Daily Notes also document `date` where applicable. | Both nodes implement get, insert, update, delete, move under `nodes/CraftDocuments/resources/block/` and `nodes/CraftDailyNotes/resources/block/`. | Covered |
| Search within one document/note | Selected Documents: `GET /blocks/search` with `documentId`, `pattern`, `caseSensitive`, `beforeBlockCount`, `afterBlockCount`. Daily Notes: `date` instead of `documentId`. Space API documentation names the query parameter `blockId`. | Selected Documents uses `documentId` in `nodes/CraftDocuments/resources/block/search.ts`; Daily Notes uses `date` in `nodes/CraftDailyNotes/resources/block/search.ts`. | Covered for the selected-documents and daily-notes scopes. Do not change to `blockId` without changing the connection contract. |
| Cross-document search | Selected Documents: `GET /documents/search`; Daily Notes: `GET /daily-notes/search`; Space: `GET /documents/search`. Search is relevance-ranked and documented as top 20 results. | Implemented in `nodes/CraftDocuments/resources/search/` and `nodes/CraftDailyNotes/resources/search/`. | Covered; document the top-20 result boundary. |
| Collections | List, schema, get items, add, update, delete items. Bodies are `items`, `itemsToUpdate`, and `idsToDelete`; `allowNewSelectOptions` is optional. The downloadable current schema describes collection-schema success as the schema object itself (the rendered page labels it `response?unknown`, which is less precise). | Both nodes implement all listed collection item operations under their `resources/collection/` trees, with shared mapping in `nodes/shared/collectionMethods.ts`. | Covered |
| Upload | `POST /upload`, raw `application/octet-stream`; selected documents target `pageId`/`siblingId`, Daily Notes target `date`/`siblingId`; response contains `blockId` and `assetUrl`. Official docs label this experimental. | Shared upload hooks and routing in `nodes/shared/uploadUi.ts`; both nodes expose File and Block upload. | Covered; experimental status should be visible to users. |
| Tasks | Daily Notes: `GET/POST/PUT/DELETE /tasks`; scopes active/upcoming/inbox/logbook. Space adds `scope=document` plus `documentId`, and Space task writes can target inbox, daily note, or document. | Daily Notes task resource is implemented in `nodes/CraftDailyNotes/resources/task/`. Documents node intentionally declares no Task resource (`nodes/CraftDocuments/CraftDocuments.node.ts:8-11`). | Covered for Daily Notes. Space/document task support is a product-scope gap only if a Space connection mode is intended. |
| Selected documents | `GET /documents`, with optional `fetchMetadata`; response items contain document IDs/titles/deletion status. | `nodes/CraftDocuments/resources/document/index.ts:2-38`. | Covered |
| Space document lifecycle | Space API additionally documents `POST /documents` with `documents` body, `DELETE /documents` with `documentIds` (soft-delete to trash), and `PUT /documents/move` with `documentIds` plus `{destination:"unsorted"}`, `{destination:"templates"}` or `{folderId}`. | No corresponding operations in the selected-documents resource. | P1 candidate only for an explicit Space API connection/resource. |
| Space folders | Space API documents `GET/POST/DELETE /folders` and `PUT /folders/move`. The page says deletion moves contained documents/subfolders to the parent (or Unsorted for a top-level folder), but its request-field description also says folders must be empty. Built-in locations cannot be deleted. | No folder resource found under `nodes/CraftDocuments/` or `nodes/CraftDailyNotes/`. | P1 candidate only for an explicit Space API connection/resource; resolve the published deletion-contract conflict before implementing destructive UI. |
| Comments | Experimental `POST /comments`, body `comments: array<object>`, response `commentId`. | No comments resource found. | P2 optional feature. |
| Connection metadata | Experimental `GET /connection`, returning `space`, `utc`, and `urlTemplates`. | Credential tests already call `/connection`; no user-facing connection resource exists. | P2 optional diagnostics/deep-link feature. |

## Pagination and response boundaries

The current official pages do not document cursor, offset, limit, or page-token
parameters for document, collection, task, or block list responses. Search
endpoints explicitly describe relevance-ranked top-20 results. The repository
therefore has no confirmed missing pagination parameter to implement; server-side pagination would require a later Craft API specification
or observed server contract. Local editor paging is independent of this boundary.

Most successful responses are documented as an object containing an `items`
array. Upload instead returns `{blockId, assetUrl}`. Collection schema returns
a `response` value. These shapes should remain operation-specific rather than
being normalized speculatively.

## Exact high-value extension schemas

If a Space API mode is approved, the minimum operations and request shapes from
the current docs are:

The current downloadable schema and the rendered official page specify these
request fields:

- `POST /documents`: `documents` array of document objects (the schema exposes
  `title`); optional `destination`, represented as either
  `{destination: "unsorted"|"templates"}` or `{folderId: "..."}`.
- `DELETE /documents`: `documentIds` array.
- `PUT /documents/move`: `documentIds` array plus the same destination forms.
- `POST /folders`: `folders` array of folder objects (the schema exposes the
  folder name and optional parent-folder placement).
- `DELETE /folders`: `folderIds` array.
- `PUT /folders/move`: `folderIds` array plus either
  `{destination: "root"}` or `{parentFolderId: "..."}`.

The rendered HTML omits some array-item details even though the downloadable
schema exposes them. Because the Space page gives conflicting descriptions of
folder deletion, the operation in version 2.7.0 is restricted to empty folders.

## Search parameter distinction

This is a material compatibility boundary:

- `nodes/CraftDocuments/resources/block/search.ts` sends `documentId`, matching
  the Selected Documents API page.
- `nodes/CraftDailyNotes/resources/block/search.ts` sends `date`, matching the
  Daily Notes API page.
- The Space API page describes `blockId` for its single-document search. That
  does not establish that `blockId` is valid for the selected-documents URL.

With a Space connection, the node now changes the single-document search
parameter to `blockId`. Selected Documents continues to use `documentId`.

## Implementation outcome in this branch

The matrix above records the baseline audit. This branch adds an explicit v2
Space scope with document create/move/trash, folder listing, and task
get/add/update/delete (including document scope). Implementations live under
`nodes/CraftDocuments/resources/{document,folder,task}`. Selected Documents
and Daily Notes version 1 remain available.

Version 2 adds searchable document/collection locators, folder paths, task
pickers and an optional Collection Update Item picker. These use n8n's documented
[listSearch/resourceLocator UI](https://docs.n8n.io/integrations/creating-nodes/reference/node-ui-elements/).
The installed `n8n-workflow@1.113.0` parameter-display and expression engines are
exercised in `nodes/shared/versionCompatibility.test.ts`.

Picker pagination is local UI paging over the returned `items` array; it adds
no undocumented cursor/query parameters to Craft requests. Collection schema
mapping accepts both the current documented `select`/string-options shape and
older `singleSelect`/object-options inputs.

Remaining gaps include deletion of populated folders, editing or removing
comments, nested block selection and server-side list pagination. Advanced
block operations and relative upload targets still support manual IDs.
Collection field clearing and a dedicated multi-select picker for single-row
editing remain outside this change.

Live verification status is recorded separately in [VALIDATION.md](VALIDATION.md);
contract and unit tests must not be mistaken for successful live API execution.
