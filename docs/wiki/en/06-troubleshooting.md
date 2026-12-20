# 06 · Troubleshooting

## The line is missing or the step stopped · Unreleased

The new [content actions](05-blocks-files.md) require node version 2 with these features. Package 2.7.0 does not include them yet.

- **Wrong day or page** – Check the Space and its date with **Connection → Get Info**. Select the existing note by a fixed date or open the document in Craft and check sharing.
- **Missing line** – **Selected Text** can include headings. **Paragraph** shows plain paragraphs. Both lists require a last edit time from Craft and skip indented lines. To keep indented children with their parent, use **Before Selected Text** at the next heading.
- **Stale selection** – Turn off **Write Changes** and select the line again. Compare position numbers for identical text. A move can also change the saved selection.
- **Nothing saved** – If `preview` is `true`, the step only showed a plan. If `changed` is `false`, the paragraph or sequence already occupies that spot or the same comment already exists.
- **Save unconfirmed** – Open Craft and check the order, files and comments before trying again. A save can succeed even if its confirmation is interrupted. To post a comment, the connection must support comments and allow writes.

## A folder or new table is missing · Since 2.7.0

- **The action is missing.** Use node version 2 with package 2.7.0 or later. Check [versions and updates](08-releases.md). [Folders](02-connections.md) require **Craft Documents** with **All Documents (Space)**.
- **Nothing changed.** If `preview` is `true`, you ran a preview. Check the destination before turning on **Write Changes** with a single input item. If `unchanged` is `true`, the folder is already there.
- **The folder cannot be deleted.** Look for documents and subfolders first. Preview again and copy the path exactly, including spaces. If two paths look the same, rename one folder in Craft.
- **The table cannot be created.** Open the document or daily note in Craft. Check the date, existing table names and all column names. Under **Choices**, enter each option once on a separate line. [Check the table form](04-collections.md)
- **The list is incomplete.** If Craft reports more results, the node stops the comparison. Refresh the selection in n8n and run a new preview.
- **The save could not be confirmed.** Open Craft first to see whether the folder or table is already there. Turn **Write Changes** off and check the target again before repeating the step.

## An AI tool cannot find an action shown in the editor · Since 2.6.1

1. Compare the version of `n8n-nodes-craft-apps3k` in **Settings → Community nodes** with the [release notes](08-releases.md). With package version 2.6.1 or later, ask the AI tool to look up the available actions again for node version 2. Existing version 1 steps keep their original actions.
2. A project preview requires a Craft connection for the entire space. Try asking for a draft such as “Plan a Kitchen garden project in Craft Documents with one task called Order seeds. Show a preview only.”
3. Check **Connection Scope → All Documents (Space)** and **Document → Create Project** in the draft. Leave **Write Changes** off. Choose **Execute step**. The preview should show `taskCount` equal to `1` without creating anything in Craft.

With **Selected Documents**, the **Document** resource offers only **List** and **Find by Link**. Choosing a scope in n8n does not extend Craft permissions. [Check the connection and project preview](02-connections.md).

## A paragraph is missing or has changed · Since 2.6.0

In **Block → Edit Paragraph**, check the document or date first. The daily note needs to exist already. Add a plain test line outside lists and subpages in Craft. Refresh **Paragraph** and search for a word in the line. If your selection is out of date, turn **Write Changes** off, select the paragraph again and check the full text in `original`. After an interruption check Craft to see if the new line was saved.

## Saving was interrupted · Since 2.6.0

Turn **Write Changes** off. Check Craft to see which steps already finished. For **429**, wait until the rate limit resets.

- **Create Project** creates the document first, then adds the tasks and finally places the introduction above them. Search for the title and add only what is missing. A repeat run stops if the document is found.
- **Restore From Trash** moves the document to the chosen destination. Check both the destination and Trash before choosing it again.
- **Sync Items** updates existing rows before adding new ones. Run the preview again. Rows that already match are marked `unchanged`. If an error mentions row 2, count from the first data row after the headings. Check the second data row and the named column.

## The connection test fails

- Copy **API URL** and **API Key** from the same connection again. A public document link cannot serve as the API URL.
- Check whether you need the credential for [documents](https://apps3k-com.github.io/n8n-nodes-craft/setup/documents/?lang=en) or [daily notes](https://apps3k-com.github.io/n8n-nodes-craft/setup/daily-notes/?lang=en). Paste just the key in **API Key**.
- For **401**, verify the key. For **403**, check sharing and, if editing, write permissions. Save the credential again after each correction.

## The credential only asks for a URL

Check **Settings → Community nodes** for `n8n-nodes-craft-apps3k`. Another Craft package may register the same credential type with different fields. Check which workflows need a package before removing it. Never append the key to the URL.

## The list is empty or shows the wrong item

- Check which documents you shared in Craft. Choose the matching **Connection Scope** in n8n. Select the document again after changing the connection.
- **Inbox**, **Active** and **Logbook** can return different tasks. For tasks in a space document, try **Document** scope.
- For identical titles, compare the document IDs. In 2.4.1 use **Document → List → Trash** to see whether a target is in Trash.
- For missing table columns, run **Collection → Get Schema** and select the table again.

## A change is missing or appears twice

Check if the item is already in Craft. A write may have succeeded even if the request timed out. Use **Update** for existing content. For files, check the field name under **Binary** and the destination.

## An option is missing

Check [Versions and updates](08-releases.md). When asking for help, include the package version, node version, operation and a redacted error message. Remove keys, connection URLs, document content and personal data.
