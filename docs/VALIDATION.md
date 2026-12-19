# Validation scope

Automated tests cover request construction, resource selectors, error propagation,
collection mapping and compatibility with saved version-1 nodes. The test suite,
build, lint and JSDoc checks passed for the version-2 implementation. An isolated
n8n runtime check exercised synthetic requests against a loopback fixture.

Separate live checks against a test space exercised document selection with
trashed entries, populated task lists, cross-document search, collection
exclusions and retrieval of matching blocks. Insert and move checks compared
the final order. Task cancellation was read back in the logbook. Attachment
checks read the submitted file names back from Craft for PDF and text.
Temporary test blocks and tasks were removed and the prior state checked.

These checks use an isolated n8n runtime. Selected Documents filtering is
covered by request tests. Live results for the test space do not establish the permissions or settings of other connections.

The documentation uses Jekyll with `docs/` as its source. Verify the home
page, both setup paths and the two eight-chapter handbooks under the project
base path. Check localized links, the changelog and the custom 404 page
after publishing.

Connection details, inventory counts, access procedures and operational evidence
are maintained separately in internal documentation.

## Version 2.6.0 checks

Tests cover Space-only project creation and restoration, duplicate titles, stale selections, partial results and separate opt-in switches. The isolated n8n router created a project in a Craft test space, checked the introduction and task dates, removed the test tasks and moved the document to Trash. Restores to Unsorted, Templates and a folder were verified. Each move checked the precise destination in the receipt and membership in the destination list. Test documents were returned to Trash. These checks do not empty Trash.

Both nodes use the same collection comparison logic. Tests cover tab-separated cells, decimal commas and points, supported columns, an incoming list, duplicate keys, change limits and partial responses. The isolated router exercised both node types using the same Space test connection. It verified mixed creates and updates, an unchanged row, a repeat run and removal of the test rows. An isolated CLI workflow used Edit Fields, Split Out and Aggregate to pass a single list with a decimal comma and a numeric zero. A dedicated Daily Notes connection and simultaneous writers were outside the live check.

Paragraph tests cover both node types, connection-specific queries, unsupported formatting, stale selections, pagination and post-write checks. An isolated n8n router created two identical lines in a test document and in an existing daily note through the same Craft Space connection. Only the chosen line changed, a second run skipped the write and a different replacement using the previous selection was blocked. The tests removed the temporary lines and verified the original content and order. The introduction of a new project appeared before both tasks in the order entered.

All seven manual examples were imported, exported and run using the packaged nodes in an isolated n8n 3.6.4 instance. Test selections were supplied after import. Only read requests were forwarded to the Craft test space. These checks do not change the installed package in any existing n8n instance.

## Version 2.5.0 checks

The npm archive excludes the incremental TypeScript build cache because its contents depend on the local checkout path. For a release, compare archives from the working tree and a clean source export, then run the packaged nodes in n8n.

Isolated n8n checks cover link resolution and a downstream read using the returned ID, document date boundaries, optional Trash filtering, repeat rules and explicit date removal. Tests against a separate Craft space confirmed that the document link token can differ from the API ID. Completing overdue fixed and flexible tasks produced different next dates. The tests read the disabled reminder back, checked text-only edits and removed the temporary tasks. Separate readbacks confirmed weekday-only daily rules, the last day of the month, a two-month annual rule and a future reminder time. Reminder delivery was not tested.

For **Add or Update Item**, isolated n8n routing tests used both credential types with a dedicated Craft test connection. Preview, creation, numeric zero, a one-column update and a repeated input behaved as expected. With two identical matches, both the title and text-key checks rejected the write. A final read after deleting the fixtures matched the original collection. Parallel writers were outside this test.

For collection views, the isolated n8n CLI fixture checks the five request routes. Live tests through n8n's router created, read, renamed, activated and removed temporary table, gallery and Kanban layouts. A fresh read confirmed that renaming kept their settings and that active views could not be removed by the node. Tests restored the original active view and checked the full view list and rows against their starting values. The Craft app's visual rendering was outside these checks.

All three example JSON files were imported into an isolated n8n 3.6.4 instance. A second export preserved their graphs and parameters. With local fixture credentials and sample inputs, the community package loader executed the examples using only GET requests to the loopback server. The link example passed the resolved API ID to the block reader. The collection example returned an update preview without writing. The inbox template also ran with the published 2.4.2 package. Tests check the links in both handbooks and exclude stored credentials from each example.
