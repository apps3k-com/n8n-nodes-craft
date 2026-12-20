# 08 · Versions and updates

Check the installed package version under **Settings → Community nodes**. Compare it with [the package on npm](https://www.npmjs.com/package/n8n-nodes-craft-apps3k). This guide can describe features before your n8n installation has them.

## Unreleased

- In node version 2 both nodes show the connected Space and its local date with [Connection → Get Info](02-connections.md).
- [Add Content, Add Comment, Move Paragraph and Delete Paragraph](05-blocks-files.md) offer a preview. Deleting a paragraph requires its exact text. The [five new examples](07-development.md) start without writing to Craft.
- Position Markdown and file uploads by selecting text. These actions still write immediately.
- Existing workflows, credentials and IDs continue to work. No migration is needed. Package 2.7.0 does not include the new actions yet.

## 2.7.0 · December 20, 2026

- With Space access, **Craft Documents** lets you [create and move folders or delete an empty folder](02-connections.md). Confirm the full path before deleting.
- Both nodes can [create a table with your own columns](04-collections.md) in a document or an existing daily note.
- **Sync Items** also compares checkboxes and multiple choices. Changing only the order of the selected options leaves the row alone. The comparison stops when Craft signals an incomplete list.
- Try [four new examples](07-development.md) before saving. Every new action starts with **Write Changes** off and requires one input item to save. Existing workflows and connections need no changes.

## 2.6.1 · December 19, 2026

n8n AI tools receive the full action list and the matching selection fields for node version 2, including **Create Project**, **Restore From Trash**, **Sync Items** and **Edit Paragraph**. [Try a project preview](06-troubleshooting.md). Node version 1 keeps its original actions and IDs. Existing workflows and credentials need no changes.

## 2.6.0 · December 19, 2026

Use node version 2 for the four new actions. Existing workflows need no changes. All [four new examples](07-development.md) start with **Write Changes** off.

- [Start a project](02-connections.md) with text and up to 20 tasks. Check the title, destination and dates before saving.
- [Bring back a document from Trash](02-connections.md) and choose where to put it. The folder picker skips the reserved Daily Notes location.
- [Compare multiple rows](04-collections.md) with a decimal point or comma. Preview the changes for each row. The default limit lets you save up to ten changes per run.
- [Edit a paragraph](05-blocks-files.md). Pick a paragraph by text and position in a document or daily note. The preview shows both versions of the text.

## 2.5.0 · December 18, 2026

Update the package under **Settings → Community nodes** and add a new Craft node to try these features. Existing version-1 nodes keep their previous fields.

- [Find documents by link](02-connections.md) and filter a space by creation, modification or daily note dates. **Hide Trash** excludes deleted documents.
- [Repeat tasks](03-tasks.md), set reminders and remove individual dates. Node version 2 validates task dates before sending them.
- [Match collection rows](04-collections.md) and preview the changes before saving. Multiple matches stop the operation. [Stock example](07-development.md).
- [Manage collection views](04-collections.md). Create a table, gallery or Kanban layout, rename it or set the active view. Removing an inactive view requires confirmation.
- [Three n8n templates](07-development.md) for the task inbox, reading by link and previewing a collection change. The templates contain no credentials.

## 2.4.2 · December 18, 2026

- The space document picker hides items in Trash. **All** is available for space task selection.
- Document exclusions work for search and collections. Searches can include full matching blocks.
- Insert and move use one unambiguous destination. Daily Notes sends the correct state for canceled tasks.
- Craft receives attachment names. Plain text uploads use binary transfer.
- Direct setup help for [Craft Documents](https://apps3k-com.github.io/n8n-nodes-craft/setup/documents/?lang=en) and [Craft Daily Notes](https://apps3k-com.github.io/n8n-nodes-craft/setup/daily-notes/?lang=en).

## 2.4.1 · December 17, 2026

Deletion and moves accept single IDs, expressions and lists. **Add Items** and **Update Items** only send the option for new select choices when requested.

## 2.4.0 · September 11, 2026

Node version 2 adds searchable lists and access to an entire space. Saved workflows can keep using node version 1 with the original input fields.

## Before updating

Back up your workflows. Use a copy to test a read, then a change to test content. The package version and the version of an individual node are separate settings.
