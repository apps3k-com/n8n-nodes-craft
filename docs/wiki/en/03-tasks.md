# 03 · Tasks

Start with **Craft Daily Notes** for a simple task list. To work with tasks in a specific document, use **Craft Documents → All Documents (Space)** and node version 2.

> **Since 2.6.0** · Use [Document → Create Project](02-connections.md) to plan up to 20 tasks for a new project at once. Keep **Write Changes** off to review the tasks and dates first.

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

## Repeat a task

> **Since 2.5.0 · Node version 2** · Available in **Craft Documents → All Documents (Space)** and **Craft Daily Notes**.

1. Choose **Task → Add**. In Daily Notes add one row per task under **Tasks to Add**.
2. Enter “Water the plants” and set **Schedule Date** to `tomorrow`.
3. Set **Repeat** to **After Completion**, **Frequency** to **Weekly** and **Repeat Every** to `2`. Craft schedules the next occurrence two weeks after you finish the task.
4. For a schedule that stays on the original cycle even if you finish late, choose **Fixed Schedule**. Pick Friday under **Weekdays**, for example. For the end of each month choose **Monthly → Days of the Month → Last Day**.
5. Reminders start off for new rules. Enable **Repeat Reminder** and set **Reminder Time** to a time such as `09:00` to receive one on the scheduled day.

Check the result with **Task → Get**. On **Update**, **Don't Change** keeps the existing schedule. Setting a new rule replaces the previous repeat settings, including the reminder. **Stop Repeating** ends the series and keeps the task.

## Remove a date

> **Since 2.5.0 · Node version 2**

In **Task → Update**, choose **Schedule Date** or **Deadline Date** under **Clear Dates**. Leave the corresponding date field empty. To set a new date, deselect it in **Clear Dates** and enter `YYYY-MM-DD`, `today`, `tomorrow` or `yesterday`. Leaving a date blank on its own keeps the current value.
