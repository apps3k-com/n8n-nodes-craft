# 03 · Tasks

Start with **Craft Daily Notes** for a simple task list. To work with tasks in a specific document, use **Craft Documents → All Documents (Space)** and node version 2.

## Find tasks

1. Choose **Task → Get**.
2. Under **Scope**, choose which tasks to see. Start with **Inbox** for the task inbox. **Active** shows active tasks, **Upcoming** shows future tasks and **Logbook** shows completed or canceled tasks.
3. For an entire space, you can also choose **Document** and select a document. Select **Execute step** and inspect the list.

> **Since 2.4.2** · **All** in a space also finds undated tasks in documents. You can use it when selecting a task for **Update** or **Delete**. The default stays **Active**.

## Change a task in a space

1. Use **Task → Add** to create “Review the quote” in a test document. Set **Location** to **Document** and select the test document. **Inbox** and **Daily Note** are also available.
2. Keep the ID returned by Craft. The node creates one task per incoming item.
3. Choose **Task → Update**. Use **Task Scope → Document** to find the task in your test document or pass its ID directly. Set **State** to **Done**.
4. Read the task again in **Logbook** or the test document. **Delete** removes a task. Always check the ID first.

You can also change the text, **Schedule Date**, **Deadline Date** or location. Empty optional fields keep their existing values.

## Tasks in Daily Notes

Under **Task → Update → Tasks to Update**, use the ID from **Get**. Under **Task → Delete**, **Task IDs** accepts one ID, comma-separated IDs or a list such as `["task-1", "task-2"]`.

> **Since 2.4.2** · **Canceled** sends the correct state to Craft, including for previously saved workflows. Check the result in **Logbook**.
