# 04 · Collections

A collection is a table in a Craft document. Each row is an item and each column is a field. The nodes work with an existing table.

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

## Compare before saving · Unreleased

Use **Collection → Add or Update Item** in node version 2 to find or create a row without knowing its internal ID. Both nodes support this operation. The selected connection needs read access to the collection and write access to save changes.

1. Choose a collection. Under **Match Column Name or ID**, select the title or a text or number column with unique values. A product code works well.
2. Under **Fields**, fill in the title and the matching column. Craft needs both for new rows. Supply other values only for columns you want to change.
3. Leave **Write Changes** off and run the step. The result shows `create` for a new row, `update` for a change and `unchanged` for identical values. Check `changes` for the previous and proposed values in each affected column.
4. Check the preview. Switch **Write Changes** on and run the step again. The node reads the table again. Only `written: true` confirms a write. Use `itemId` to reference the row in another step.

Matching ignores leading and trailing spaces and respects letter case. Use a text column for codes like `007`. Empty fields keep existing values. Multiple matches stop the operation. Remove the duplicates or select a unique column. Use **Add Items** or **Update Items** for relations.

Send one input at a time when saving. Use [Loop Over Items](07-development.md) with **Batch Size** `1`. Each comparison reads every row without nested content. Concurrent runs for the same key can create duplicates between reading and saving. After a connection failure, check the collection before trying again.

## Delete rows

**Delete Items** takes row IDs under **Item IDs**. Get them from **Get Items**. Enter a single ID, comma-separated IDs or a list such as `["item-1", "item-2"]`. Check the table and the rows before deleting.
