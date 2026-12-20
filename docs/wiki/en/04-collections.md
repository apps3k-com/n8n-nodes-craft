# 04 · Collections

A collection is a table in a Craft document or daily note. Each row is an item and each column is a field.

## Create a table with your own columns · Unreleased

**Collection → Create Collection** requires the upcoming build of node version 2. Package 2.6.1 does not include it yet. Start with one of the [two table examples](07-development.md) or use **Manual Trigger** and one Craft step.

1. In **Craft Documents**, select a shared **Document** by searching for its title or pasting a Craft link. This works with both **Selected Documents** and **All Documents (Space)**. In **Craft Daily Notes**, enter the date of an existing note in **Daily Note Date**, such as `2027-05-01`. You can also use `today`, `yesterday` or `tomorrow`.
2. Set **Position** to **End** to place the table below the page content or **Start** to put it above. Enter `Herbs` as the **Collection Name**. Set **Title Column** to `Plant`. This column will hold the name of each plant.
3. Under **Extra Columns**, click **Add Column** for each new column. Set **Column Name** to `Count` and **Column Type** to **Number**. Add `Season` as **Multiple Choice**. The daily note example uses **Single Choice** for just one season. In **Choices**, enter `Spring`, `Summer` and `Autumn` on separate lines. Choose **Checkbox** for `In stock`.
4. Leave **Write Changes** off and click **Execute step**. Check the page, `position`, `titleColumn` and `columns`. When `preview` is `true`, the page stays unchanged.
5. If everything looks right, turn on **Write Changes** and run with one input item. A successful step returns `written` set to `true` and a `collectionId`. Open the page in Craft. The new table is empty. Use **Add Items** or **Sync Items** to fill it.

For a simple list, the title column is enough. You can add up to 20 extra columns. Choose from **Text**, **Number**, **Date**, **URL**, **Email**, **Phone**, **Checkbox**, **Link to a Craft Block**, **Single Choice** and **Multiple Choice**. Both choice types take one option per line. A comma stays part of the name.

Use a unique name for every column. If a table with that name already exists at the top level of the page, the step stops. This action leaves existing tables alone and cannot link tables through relations. The value of `today` changes each day. Use a fixed date while testing to identify the exact note.

### Compare checkboxes and multiple choices · Unreleased

Choose your new document table in the [checkbox and multiple choice example](07-development.md). Run **Sync Items** with **Write Changes** off. For an empty table, `summary` shows two proposed additions.

- Enter `Yes` or `No` under **In stock**. You can also use `true` and `false`, `1` and `0`, `Ja` and `Nein` or `Wahr` and `Falsch`. Leave a cell empty to keep its current value.
- For **Mint**, put `Spring` and `Summer` on two lines **inside the same spreadsheet cell** under **Season**. Then copy the range including its headings. Commas stay part of a choice. Use the spelling shown by **Show Column Names**. Include every option you want to keep. Saving a filled cell replaces the previous selection.
- From a previous step, you can pass native booleans and a list of selected names. An empty list keeps the current choices.
- Check the changes under `rows`. If you save and compare again, `unchanged` should be `2`. Reordering the same seasons also leaves the row unchanged.

## Find and read a table

1. Open a table in Craft and check that your connection has access to its document.
2. Run **Collection → List** in n8n. Use **Collection → Get Items** to choose the table and read its rows.
3. **Get Schema** shows the columns and choices available in the table.

> **Since 2.4.2** · When listing collections across a space, **Filter by Documents → Filter Mode → Exclude** removes collections in the excluded documents. In 2.4.1, use **Include** with the documents you want.

## Add or change a row

1. Choose **Add Items** for a new row or **Update Items** for an existing row.
2. Pick the table. The node loads its columns, including text, numbers, dates and dropdowns. Fill in the fields directly.
3. To edit a row in node version 2, use **Item Selection → Select Item** and select the row. **Map Item ID** takes a row ID from a previous step.
4. Leave **Allow New Select Options** off to use existing choices. Since 2.4.1, the node sends the option only when enabled.
5. Verify the row with **Get Items**. If a write fails, check whether the row already exists before retrying.

In **Relations**, choose a relation field, then select the target rows. The connection must have access to the related table.

## Compare before saving · Since 2.5.0

Use **Collection → Add or Update Item** in node version 2 to find or create a row without knowing its internal ID. Both nodes support this operation. The selected connection needs read access to the collection and write access to save changes.

1. Choose a collection. Under **Match Column Name or ID**, select the title or a text or number column with unique values. A product code works well.
2. Under **Fields**, fill in the title and the matching column. Craft needs both for new rows. Supply other values only for columns you want to change.
3. Leave **Write Changes** off and run the step. The result shows `create` for a new row, `update` for a change and `unchanged` for identical values. Check `changes` for the previous and proposed values in each affected column.
4. Check the preview. Switch **Write Changes** on and run the step again. The node reads the table again. Only `written: true` confirms a write. Use `itemId` to reference the row in another step.

Matching ignores leading and trailing spaces and respects letter case. Use a text column for codes like `007`. Empty fields keep existing values. Multiple matches stop the operation. Remove the duplicates or select a unique column. Use **Add Items** or **Update Items** for relations.

Send one input at a time when saving. Use [Loop Over Items](07-development.md) with **Batch Size** `1`. Each comparison reads every row without nested content. Concurrent runs for the same key can create duplicates between reading and saving. After a connection failure, check the collection before trying again.

## Compare multiple rows · Since 2.6.0

Use **Collection → Sync Items** to add rows and update existing values. Both **Craft Documents** and **Craft Daily Notes** support this in node version 2 for collections your connection can access.

### Copy cells from a spreadsheet

| Plant | Count |
| --- | --- |
| Mint | 2 |
| Sage | 4 |

1. Create a test collection in Craft with a title column **Plant** and a number column **Count**. Add “Mint” with a count of 1.
2. Connect a **Manual Trigger**, then choose **Sync Items** and the collection. Select **Row Source → Show Column Names** and click **Execute step**. Copy the headings from `header`. The `columns` list also shows available choices.
3. Make the range shown above in your spreadsheet. Copy all six cells and paste them into **Row Source → Paste Rows → Rows**. Copying the cells keeps tabs between the columns.

4. Select the title under **Match Column Name or ID**. Leave **Write Changes** off and click **Execute step**. In `summary`, look for one `update` and one `create`. Check the details under `rows`. Only the count changes for Mint, from 1 to 2.
5. Once you have checked the preview, enable **Write Changes** and run again. Both rows should appear in Craft. Running again with the same values reports two `unchanged` rows and `written` stays `false`.

### Use a list from a previous step

If a step returns multiple items, add an n8n **Aggregate** step before **Sync Items**. Choose **All Item Data (Into a Single List)** and set **Put Output in Field** to `data`. In **Sync Items**, choose **List From Previous Step** and set **List Field** to `data`. The field names in each item must match the visible column names. Rename them with **Edit Fields** if needed. Send one item containing this list.

### What gets saved

- Every row needs a title. Match on a title, text or number. Values are case-sensitive. A text column preserves “007”. Duplicate input keys or multiple matches for any row stop the whole batch.
- Package 2.6.1 supports titles, text, numbers and existing single-select choices. The unreleased feature above adds checkboxes and multiple choices. Leave out other columns. Blank cells preserve saved values. The node never deletes rows.
- In **Decimal Separator** choose **Point (1.25)** for `1.25` or **Comma (1,25)** for `1,25`. Omit thousands separators. Numeric values from a previous step keep their value.
- Each list can contain up to 50 data rows and 100,000 characters. **Write Limit** counts only new and changed rows. It defaults to 10. If `withinLimit` is `false`, the node saves nothing. Split the rows or raise the limit after checking the preview.
- The node compares again before saving and reads the result back. Avoid concurrent changes to the same rows. [Recover from an interrupted run](06-troubleshooting.md) · [Try the template](07-development.md)

## Views for the same rows · Since 2.5.0

A view controls how Craft displays a collection. **List Views** shows the stored layouts. Look for `isActive` to identify the active one. Use **Get Items** for rows. Filters and sorting apply to the display in Craft. Reading items in n8n still returns the rows of the whole collection.

Both nodes offer these actions in node version 2. Choose a connection that can access the collection. Changes require write access and affect the view stored in Craft.

1. Choose **Collection → Create View**, then select a collection. Under **View Name**, enter an unused name such as **Deliveries**.
2. Under **Layout**, **Table** shows rows and columns, **Gallery** shows cards and **Kanban** groups cards into columns. For Kanban, select a field such as the **Status** text column under **Group By Column Name or ID**. Number columns are available for sorting.
3. Optionally select a field under **Sort By Column Name or ID**. Turn on **Descending** to put the largest value first.
4. Check the result using **List Views**. Choose **Set Active View** to make the view active for the collection. **Rename View** changes only its name.
5. To remove a view, choose **Delete View**. Check your selection and enable **Confirm Delete View**. The rows stay in the collection. Activate a different view first. The last view stays protected.

If the name is taken, check **List Views** before trying again. Send one input at a time for changes. Choose **From List** to search for a view by name.

## Delete rows

**Delete Items** takes row IDs under **Item IDs**. Get them from **Get Items**. Enter a single ID, comma-separated IDs or a list such as `["item-1", "item-2"]`. Check the table and the rows before deleting.
