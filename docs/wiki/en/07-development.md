# 07 · Workflow examples

Start with **Manual Trigger** and one incoming item. For writes, use test content you can reopen in Craft.

## Start from a template · Unreleased

These workflows start manually. They contain no credentials and make no changes to Craft with the supplied settings. Use the last two examples once the respective actions appear in your node.

| Template | What to select | What you should see after running |
| --- | --- | --- |
| <a href="../../examples/craft-inbox.json" download>Download the task inbox example</a> | Your **Craft Daily Notes** connection | Your tasks in `items`. Also works with package 2.4.2. |
| <a href="../../examples/craft-document-by-link.json" download>Read a document by link</a> | The same Space connection in both steps and a link under **Document Link** | The second step reads the matched document and its first level of content. |
| <a href="../../examples/craft-row-preview.json" download>Preview a collection change</a> | A Space connection, a collection and the title and proposed values under **Fields** | `changes` shows the differences. **Write Changes** stays off. |

1. Save a JSON file from the table. On the GitHub file page, choose **Download raw file**.
2. Start a blank workflow in n8n. Open the three-dot menu in the top right and choose [**Import JSON**](https://docs.n8n.io/build/manage-workflows/export-and-import/).
3. Select the file. Open each Craft step and select your connection. Fill in the remaining settings from the table.
4. Click **Execute workflow** and review the last step's output. If an action is missing, [check the installed package and version](08-releases.md).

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

## Sync stock levels · Unreleased

1. Make a test collection with the title field **Product**, a text column **Product code** and a number column **Stock**. Add one row with **Lantern**, **L-007** and **3**.
2. Connect **Manual Trigger** to **Craft Documents → Collection → Add or Update Item**. Select the table and match on **Product code**. Enter the same values under **Fields** and change **Stock** to **5**.
3. Leave **Write Changes** off. Only stock should change from 3 to 5 under `changes`. If you see `create`, check the table and product code before saving.
4. Turn **Write Changes** on and run the workflow twice. The first run updates the row. The second reports `unchanged`.

For multiple products, put **Loop Over Items** with **Batch Size** `1` before the Craft node. Connect its **loop** output to the Craft node and return the result to the input of **Loop Over Items**. Continue from the **done** output after the last product.
