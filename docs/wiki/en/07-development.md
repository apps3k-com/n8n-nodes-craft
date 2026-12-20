# 07 · Workflow examples

Start with **Manual Trigger** and one incoming item. For writes, use test content you can reopen in Craft.

## Start from a template · Since 2.5.0

These workflows start manually. They contain no credentials and make no changes to Craft with the supplied settings. The last two examples require package 2.5.0 or later.

| Template | What to select | What you should see after running |
| --- | --- | --- |
| <a href="../../examples/craft-inbox.json" download>Download the task inbox example</a> | Your **Craft Daily Notes** connection | Your tasks in `items`. Also works with package 2.4.2. |
| <a href="../../examples/craft-document-by-link.json" download>Read a document by link</a> | The same Space connection in both steps and a link under **Document Link** | The second step reads the matched document and its first level of content. |
| <a href="../../examples/craft-row-preview.json" download>Preview a collection change</a> | A Space connection, a collection and the title and proposed values under **Fields** | `changes` shows the differences. **Write Changes** stays off. |

1. Save a JSON file from the table. On the GitHub file page, choose **Download raw file**.
2. Start a blank workflow in n8n. Open the three-dot menu in the top right and choose [**Import JSON**](https://docs.n8n.io/build/manage-workflows/export-and-import/).
3. Select the file. Open each Craft step and select your connection. Fill in the remaining settings from the table.
4. Click **Execute workflow** and review the last step's output. If an action is missing, [check the installed package and version](08-releases.md).

## Four new previews · Since 2.6.0

These four examples require package 2.6.0 or later. Import the file as described above and select a **Craft Documents** connection for **All Documents (Space)**. Leave **Write Changes** off for your first run.

| Template | How to try it | Result |
| --- | --- | --- |
| <a href="../../examples/craft-project-preview.json" download>Plan a kitchen garden</a> | Choose an unused title. Edit the introduction and two tasks. | `taskCount` is 2. The tasks are scheduled for today and tomorrow. |
| <a href="../../examples/craft-restore-preview.json" download>Preview a restore</a> | Move your own blank test document to Trash in Craft. Choose it under **Document in Trash**. | You see its title and **Unsorted** as the destination. The document is still in Trash. |
| <a href="../../examples/craft-sync-preview.json" download>Compare two spreadsheet rows</a> | Choose an empty test collection with a title column **Plant** and a number column **Count**. Adjust the first line of **Rows** if your columns have different names. | You see two proposed additions for **Mint** and **Sage**. The `written` value is `false`. |
| <a href="../../examples/craft-paragraph-preview.json" download>Edit a paragraph</a> | Write “Meet on Friday.” as a plain line in a test document. Choose the document and paragraph. | The output includes “Meet on Friday.” and the proposed “Meet on Saturday.” |

Before saving, follow the steps for [projects and Trash](02-connections.md), [comparing rows](04-collections.md) and [editing paragraphs](05-blocks-files.md).

## Plan folders and tables · Since 2.7.0

These four examples require node version 2 and package 2.7.0 or later. Import a file as described above. Keep **Write Changes** off, run the workflow and check that `preview` is `true` and `written` is `false`.

| Example | What to try | Result |
| --- | --- | --- |
| <a href="../../examples/craft-folder-preview.json" download>Plan a folder</a> | Choose **All Documents (Space)**. If **Kitchen garden** already exists, change **Folder Name**. | `path` shows the proposed folder at the top level. |
| <a href="../../examples/craft-collection-create-preview.json" download>Plan a table in a document</a> | Choose a Space connection and a test document without a table named **Herbs**. | The preview places **Herbs** at the end of the document. **Plant** is the title column. |
| <a href="../../examples/craft-daily-collection-preview.json" download>Plan a table in a daily note</a> | Choose your **Craft Daily Notes** connection. Open an existing note in Craft and enter its date in **Daily Note Date**. | `date` shows the selected day. The table will appear at the start of the note. |
| <a href="../../examples/craft-choices-preview.json" download>Compare checkboxes and multiple choices</a> | Select the empty **Herbs** table from the document example. Its **Season** field allows multiple choices. | **Mint** has two seasons and a checked box, **Sage** has one season and an unchecked box. The preview adds no rows. |

Both tables include **Count**, **Season** and **In stock**. In the document, **Season** allows multiple choices. In the daily note it allows one. For the fourth example, first save the empty table from the document example once in your test document. Turn **Write Changes** off again. See [folders](02-connections.md) and [tables](04-collections.md) for the next steps.

## Check the Space and preview content · Unreleased

These five templates need node version 2 with the new actions. Package 2.7.0 does not include them yet. Import the file as described above and select the matching connection. All templates leave Craft unchanged with the supplied settings.

| Template | How to try it | Result |
| --- | --- | --- |
| <a href="../../examples/craft-space-check.json" download>Check the Space and date</a> | Select your **Craft Documents** connection and run the workflow. | `spaceName` and `today` identify the Space and its local date. |
| <a href="../../examples/craft-content-preview.json" download>Plan a picnic</a> | Select a shared test document. | `lines` shows a heading, date, bullet and checklist item. |
| <a href="../../examples/craft-daily-content-preview.json" download>Preview a morning checklist</a> | Select **Craft Daily Notes** and a day with an existing note. | A heading and two tasks would appear at the top. |
| <a href="../../examples/craft-comment-preview.json" download>Preview a comment</a> | Choose a document and pick a heading in **Selected Text**. | Check `text` and `comment` for the heading and question before posting. |
| <a href="../../examples/craft-move-preview.json" download>Preview a paragraph move</a> | Choose a plain paragraph and a different heading on the same page. | Compare `originalPosition` and `newPosition` to see where the line would go. |

The new document templates default to **Selected Documents**. For a Space connection, choose **All Documents (Space)**. Leave **Write Changes** off until you have checked the destination and content. [Step-by-step guide](05-blocks-files.md)

## Check the task inbox

Manual Trigger → Craft Daily Notes

1. Choose **Task → Get** and set **Scope** to **Inbox**.
2. Select **Execute workflow**. Open the output of the Craft step.
3. Look under `items` for tasks in the inbox. An empty inbox can produce an empty list.

## Append to a daily note

Manual Trigger → Craft Daily Notes → Craft Daily Notes

1. Choose a date in Craft for your test.
2. In the first Craft step choose **Block → Insert**, set **Insert Position → End of Document** and enter your chosen date under **Target Date**. Put “Test from n8n” in **Markdown Content**.
3. In the second Craft step choose **Block → Get** and the same date. Run the workflow once.
4. Check for the text in the second output and in Craft. Each additional run adds a new entry.

## Correct a table row

Manual Trigger → Craft Documents → Craft Documents

1. Choose **Collection → Update Items**, select your test table and use **Item Selection → Select Item**. Select one row and change a text field.
2. In the next step choose **Collection → Get Items** and the same table.
3. Verify that the new text is in the intended row. For repeat runs, use **Map Item ID** to map a row ID.

For more examples, see [Tasks](03-tasks.md), [Collections](04-collections.md) and [File uploads](05-blocks-files.md).

## Sync stock levels · Since 2.5.0

1. Make a test collection with the title field **Product**, a text column **Product code** and a number column **Stock**. Add one row with **Lantern**, **L-007** and **3**.
2. Connect **Manual Trigger** to **Craft Documents → Collection → Add or Update Item**. Select the table and match on **Product code**. Enter the same values under **Fields** and change **Stock** to **5**.
3. Leave **Write Changes** off. Only stock should change from 3 to 5 under `changes`. If you see `create`, check the table and product code before saving.
4. Turn **Write Changes** on and run the workflow twice. The first run updates the row. The second reports `unchanged`.

For multiple products, put **Loop Over Items** with **Batch Size** `1` before the Craft node. Connect its **loop** output to the Craft node and return the result to the input of **Loop Over Items**. Continue from the **done** output after the last product.
