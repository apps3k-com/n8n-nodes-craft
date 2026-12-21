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

## Version 2.8.0 checks · Guided content

Automated tests cover all 14 styles, punctuation in literal text, local dates that differ from UTC, manual write switches, single-item writes, stale and cross-page selections, incomplete responses, duplicate prevention, exact deletion confirmation and checks after saving. Version 1 retains its original action set. The n8n catalogue checks both nodes and their AI tools, including nested line controls and text-relative positions.

The isolated n8n 3.6.4 runtime fixture includes 30 additional scenarios. It exercises previews, writes, unchanged repeats, Markdown insertion and actual binary inputs at both upload entry points against synthetic responses. The complete fixture covers 106 scenarios. The workflow builder lists 44 Craft Documents actions and 33 Craft Daily Notes actions in node version 2. Version 1 keeps 16 and 19 actions respectively.

Two separate n8n workflows each ran 15 Craft steps with a dedicated test Space, once in a document and once in an existing daily note. They added a mixed sequence of 15 lines, posted a comment, moved and deleted individual test paragraphs, inserted Markdown, placed two files around a heading and reused the Space date. Each workflow made seven writes. Repeating the same content and comment added no second copy. Checks compared the resulting text, order, comment and attachment positions. The test data was removed and the original inventory verified.

All 16 manual examples were imported, exported and run with test targets. They preserved their parameters, links between steps and inactive status. The workflows made only read requests. This exercises the Space connection. Separate credentials restricted to Selected Documents or Daily Notes can have different permissions. No concurrent editor or notification delivery was tested.

## Version 2.7.0 checks · Folders and tables

The folder tests cover paths, nested moves, repeated moves, duplicate names, built-in locations, cycles and incomplete lists. Deletion requires an exact path and fresh checks of both documents and subfolders. The tests simulate changes before deletion and missing IDs after a write. No test deletes a populated folder in Craft.

The table tests cover both node types, blank and duplicate names, option labels, column limits, placement and readback. A test Space accepted tables with just a title, all ten supported additional column types and 20 extra columns. A 21st extra column is rejected locally. Row tests cover checked and unchecked values, multiple choices in spreadsheet cells and native lists, option reordering and incomplete write responses.

An isolated n8n 3.6.4 workflow used a dedicated Craft test Space. It created a top-level folder and child, moved the child to the top level and back, and removed the empty folders. It created tables in a document and a daily note, saved two rows, changed one checkbox and compared the values again. Reordering the same choices did not cause an update. The test data was removed and the original contents checked. These checks used one Space connection. They do not prove the access rules of a separately restricted connection.

All eleven manual examples were imported into n8n and exported again. After selecting test targets, the examples made only read requests. The checks verified both the saved parameters and the results.

To reproduce the offline workflow check after `npm run build`, run the following command. The script starts n8n on loopback with a temporary SQLite profile, stops it after initialization and runs the CLI against synthetic Craft responses. This initializes the test profile's credential key. It uses no existing login or database.

```sh
docker run --rm --network none --read-only --tmpfs /tmp \
  -e HOME=/tmp -e NODE_PATH=/usr/local/lib/node_modules/n8n/node_modules \
  -e N8N_BINARY=/usr/local/lib/node_modules/n8n/bin/n8n \
  -v "$PWD/scripts:/qa/scripts:ro" -v "$PWD/dist:/qa/dist:ro" \
  -w /qa --entrypoint node n8nio/n8n:3.6.4 scripts/runtime-smoke.cjs
```

The 2.7.0 check includes 76 scenarios and compares the outgoing methods, paths, query parameters and bodies. Use the AI test below to check the new fields, including column choices and folder confirmation. The 2.7.0 totals for node version 2 are 39 Documents and 28 Daily Notes actions. Version 1 keeps 16 and 19 respectively.

## Version 2.6.1 checks · AI tool descriptions

The regression tests cover both node versions, their action lists, nested task fields,
collection selectors and document connection scopes. The integration check loads the
built package in n8n 3.6.4 and calls its `get_node_types` handler locally for the two
nodes and their two AI tool variants. It checks explicit versions and the default
lookup. No Craft connection or running n8n server is required.

After `npm run build` and `npm test`, run `npm run test:ai-types` with `N8N_DIR` set to
the directory containing n8n's `package.json`. The check uses n8n internals, so
verify the loader and tool imports when testing a different n8n release.
To check the packed artifact with an isolated n8n installation, use the following
commands from the project directory.

```sh
package_dir=$(mktemp -d)
npm pack --ignore-scripts --pack-destination "$package_dir"
tar -xzf "$package_dir"/*.tgz -C "$package_dir"
docker run --rm --network none --read-only --tmpfs /tmp \
  -e HOME=/tmp -e N8N_USER_FOLDER=/tmp/home \
  -e NODE_PATH=/usr/local/lib/node_modules/n8n/node_modules \
  -v "$package_dir/package:/package:ro" \
  -v "$PWD/scripts/check-ai-types.cjs:/test.cjs:ro" \
  --entrypoint node n8nio/n8n:3.6.4 /test.cjs /package
```

Package 2.6.1 has 35 Documents and 27 Daily Notes actions for version 2,
and 16 and 19 respectively for version 1. Each AI tool must match the corresponding node.
Connection permissions and the scope selected in the editor still apply.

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
