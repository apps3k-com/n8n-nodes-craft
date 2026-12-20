# 02 · Connections and nodes

The connection in Craft determines what you can access. Pick the matching scope in n8n. If you only work on a single project, you can share just its documents.

## Check the Space and its date · Unreleased

If you use several connections, check the destination before your first write. This requires node version 2 with the new action. Package 2.7.0 does not include it yet.

1. Connect **Manual Trigger** to **Craft Documents** or **Craft Daily Notes** and select your connection.
2. Choose **Connection → Get Info**, then **Execute step**. This changes nothing in Craft.
3. Compare `spaceName` with the name in Craft. Check `timeZone` and `today` for the time zone and today's date in that Space. `localTime` and `utcTime` show the local time and UTC.

If the name is wrong, switch connections and check again. Craft sharing settings determine which documents you can read and where you can write. To keep the date fixed for this run, drag the `today` result into **Daily Note Date** in the next step. Use the same Space for both steps. [Download the example](07-development.md)

## Individual documents

In [Craft Documents](https://apps3k-com.github.io/n8n-nodes-craft/setup/documents/?lang=en), set **Connection Scope** to **Selected Documents**. Share each required document in Craft. You can search its content, add text, upload files and work with collections.

## An entire space

Choose **All Documents (Space)** with a matching Craft connection. Node version 2 also lets you list folders, create and move documents and manage [tasks](03-tasks.md).

- Use **Document → Create**, enter a title and set **Destination** to a folder, **Unsorted** or **Templates**.
- **Document → Delete** moves a document to Trash. Get its ID from **Document → List → Location → Trash**. To restore it, choose **Move**, select **ID**, enter the ID and pick a destination folder.
- Use **From List** to search by title. **By ID** takes an identifier from a previous step. The ID helps distinguish documents with the same title.

> **Since 2.4.2** · The document picker hides trashed documents. **List → All Locations** can still include items in Trash. Verify the destination before writing.

## Create, move and remove folders · Since 2.7.0

Use **Craft Documents** node version 2 with **All Documents (Space)**. You need package 2.7.0 or later. Start with **Manual Trigger** and one input item. The [folder example](07-development.md) starts with **Write Changes** off.

1. Choose **Folder → Create**. Enter `Garden` in **Folder Name**. Keep **Destination → Top Level** to place it at the top of the space.
2. Click **Execute step**. Check the proposed `path` in the output. You should see `preview` set to `true` and `written` set to `false`. If a folder with that name already exists there, choose another name.
3. If the destination is correct, turn on **Write Changes** and run the step once. Check `written` and open the folder in Craft. Turn **Write Changes** off again.
4. To add a subfolder, enter `Herbs`. Select **Inside a Folder** and search for `Garden` under **Parent Folder**. Check that `path` now reads `Garden / Herbs` before saving.

### Move a folder

Choose **Folder → Move** and select the **Folder to Move**. Compare `sourcePath` with `path`. All documents and subfolders move with the folder. Choose the top level or another folder as the destination. You cannot move a folder into itself or a subfolder of its own. If `unchanged` is `true`, the folder is already there and nothing moves.

### Delete an empty folder

Choose **Folder → Delete Empty Folder** and search by full path under **Empty Folder**. The list shows only folders with no documents or subfolders. Run the preview first. When you are sure, enable **Write Changes** and enter the exact `path` in **Confirm Folder Path**, including spaces around `/`. Execute the step once.

The node checks the contents and path again before deleting. Craft does not lock the folder during these checks. Only delete it when nobody else is working in it. Do not rely on recovering deleted folders from Trash.

## Daily notes

Use [Craft Daily Notes](https://apps3k-com.github.io/n8n-nodes-craft/setup/daily-notes/?lang=en) to find a note by date. Enter `today`, `tomorrow`, `yesterday` or a date such as `2026-09-10`. Daily notes use their own credential.

## Limit your search

In **Search → Search Across Documents**, enable **Filter by Documents** and enter document IDs from **Document → List**. **Include** limits the search to these documents. **Exclude** is intended to leave them out.

> **Since 2.4.2** · In 2.4.1, **Exclude** for an entire space can return the very matches you wanted to omit. Until you update, use **Include** with the desired documents. With the fix, n8n removes excluded matches from the up to 20 results returned by Craft. You may get a shorter list. Enable **Include Matching Blocks** to receive the matched blocks and their IDs as well.

## Find a document by link

> **Since 2.5.0 · Node version 2** · Works with **Selected Documents** and **All Documents (Space)**.

1. Open a document in Craft. Copy its document link in the app or copy the web editor address.
2. Paste the link into the **From List** search box and select the title that appears.
3. For links supplied by an earlier step, choose **Document → Find by Link**. Drag the field containing the link into **Document Link**. Select **Execute step**. Check `title`, then use **By ID** in the next step with the returned `id`.

The last part of the address can differ from the ID you need. The node matches the link against documents available through your connection. Public share links and individual block links are unsupported. If no match appears, check permissions and Trash or search by title.

## Filter documents by date

> **Since 2.5.0 · All Documents (Space)**

Choose **Document → List**. Turn on **Hide Trash** to skip deleted documents. Under **Date Filters → Add Date Filter**, use **Created From** for the creation date or **Last Modified From** for changes. Choose the corresponding **Through** field for the end date. Both boundary dates are included.

For today's note choose **Location → Daily Notes** and enter `today` in both **Daily Note From** and **Daily Note Through**. If the note does not exist, the list is empty. Choose **Location → Trash** when you need deleted documents.

## Start a project with tasks · Since 2.6.0

Use node version 2 and **Craft Documents → All Documents (Space)**. Start with a **Manual Trigger** as the only previous step to send one input item.

1. Choose **Document → Create Project**. Enter an unused **Title** such as “Kitchen garden”. Choose **Unsorted** or pick a **Folder**.
2. Write a goal under **Introduction**. Use **Add Task** to add up to 20 tasks. An introduction on its own also works.
3. For “Order seeds”, enter `tomorrow` under **Schedule Date**. You can also set a **Deadline Date**. Use a date such as `2027-05-01` or `today`, `tomorrow`, `yesterday`. Leave both fields empty for an undated task.
4. Keep **Write Changes** off and click **Execute step**. Check the title, destination, introduction and tasks. With one task, `taskCount` will be `1`. Nothing has been created yet.
5. Turn on **Write Changes** and run the step once. Open your project in Craft. The result includes the document ID, block IDs and task IDs.

An active document with the same title anywhere in the space stops the run, even in another folder. The title check ignores case. Avoid parallel runs for the same title. Craft creates the document, adds the tasks and places the introduction above them. [What if only part of the project appears?](06-troubleshooting.md)

## Restore a document from Trash · Since 2.6.0

1. With the same Space connection, choose **Document → Restore From Trash**. Search by title in **Document in Trash**. Compare the last change time and ID if titles match.
2. Select **Unsorted**, **Templates** or **Folder** as the destination. Pick the folder yourself if you want to restore the previous location.
3. Keep **Write Changes** off and use **Execute step** to check the title and destination path. Turn on the switch and run the step again to move the document.
4. Find your document at the destination. The node checks that its ID appears there and has left Trash.

Daily notes are excluded. If an entry is missing, refresh the list and check Trash in Craft. [Try the templates](07-development.md)
