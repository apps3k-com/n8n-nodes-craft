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

## Delete rows

**Delete Items** takes row IDs under **Item IDs**. Get them from **Get Items**. Enter a single ID, comma-separated IDs or a list such as `["item-1", "item-2"]`. Check the table and the rows before deleting.
