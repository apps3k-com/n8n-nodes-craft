# Connect API modernization

The implementation keeps Selected Documents, Daily Notes and Space contracts
separate. Saved node version 1 retains its parameters and string IDs. Node version 2
adds searchable selectors, Space document operations and task management.

Implemented features include named document, collection, folder and task
selectors, direct IDs, local picker pagination, space document management,
task operations, collection schema compatibility and clear selection errors.

Version 2.7.0 adds Space folder creation, moves and deletion of empty
folders with path confirmation. Both nodes can preview a new table and
its columns before saving. Sync Items accepts checkboxes and multiple
choices. Four manual examples cover the new forms and the comparison.

Version 2.6.1 separates the descriptions for node versions 1 and 2. The n8n
workflow builder and AI tools can find the complete action list for each
version. The connection scope still determines which actions are available.

Version 2.6.0 adds a project starter, document restoration,
multi-row collection previews and paragraph editing by text and position.
The four new manual examples use separate write switches. They show how to
check the destination, planned tasks, paragraphs or cell differences before
changing Craft.

Version 2.5.0 adds link lookup, date filters, repeating tasks, row previews
and saved collection views. The guide includes three manual workflow
examples that start with writes disabled.

Version 2.4.2 fixes cover the Space document picker, task scopes, search and
collection filters, block positions and attachment names. The
[public guide](https://apps3k-com.github.io/n8n-nodes-craft/) includes
connection-specific setup and troubleshooting in two languages.

Unreleased work adds Space and date information, guided text styles, comments,
paragraph moves and guarded paragraph deletion. Markdown insertion and uploads
can use a searchable text reference. The earlier ID-based controls remain available.

Replacing table definitions, creating relations between tables, editing comments
and working with nested blocks remain open.
See [API coverage](CONNECT_API_COVERAGE.md) and [validation scope](VALIDATION.md).
Operational plans and environment-specific acceptance evidence are maintained
separately in internal documentation.
