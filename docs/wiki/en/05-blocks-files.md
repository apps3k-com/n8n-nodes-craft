# 05 · Blocks and files

A paragraph, heading or attachment is a block. Use **Block → Get** to read the content of a document or daily note and find the individual block IDs.

## Insert text

1. Choose **Block → Insert** and enter “Next meeting on Friday” under **Markdown Content**. Plain text works.
2. Under **Insert Position**, select the start or end. In **Craft Documents** pick the document. In **Craft Daily Notes** enter the date.
3. Run the step once. Use **Block → Get** to check the content again.

For **Before Block** or **After Block**, enter the ID of an existing block under **Reference Block ID**. Drag its `id` field from the output of the previous step into the input.

> **Unreleased** · When inserting or moving blocks, the node sends just the document, date or reference block required for the selected position. If a relative position fails on an earlier version, try the start or end.

To move content, enter the IDs of the blocks to move in **Block → Move → Block IDs** and select the destination under **Position**. **Block → Delete** removes the specified blocks. Both accept one ID, comma-separated IDs or a list such as `["block-1", "block-2"]`.

## Attach a file

1. Open **Output → Binary** on the previous step. Find the name of the field holding the file, for example `data`.
2. Choose **File → Upload** or **Block → Upload File**. Enter that field name under **Input Binary Field**.
3. Set **Position** to the start or end and supply a document or date. For **Before** or **After**, enter the neighboring block's **Sibling Block ID**.
4. Optionally enter `Minutes.pdf` under **File Name**. Check `blockId`, `assetUrl` and `fileName` in the output. Each incoming item uploads one file.

In 2.4.1, the file name only affects n8n output. **Unreleased** changes also send the name to Craft for file attachments, falling back to the original name if left blank. Plain text files use binary transfer. Images and videos keep their media presentation. Craft marks uploads as experimental.
