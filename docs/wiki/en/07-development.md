# 07 · Workflow examples

Start with **Manual Trigger** and one incoming item. For writes, use test content you can reopen in Craft.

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
