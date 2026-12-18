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
covered by request tests. Live verification of every connection type and
deployment of an updated package remain separate steps.

The documentation uses Jekyll with `docs/` as its source. Verify the home
page, both setup paths and the two eight-chapter handbooks under the project
base path. Check localized links, the changelog and the custom 404 page
after publishing.

Connection details, inventory counts, access procedures and operational evidence
are maintained separately in internal documentation.
