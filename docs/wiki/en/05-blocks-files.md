# 05 · Blocks and files

A paragraph, heading or attachment is a block. Use **Block → Get** to read the content of a document or daily note and find the individual block IDs.

## Edit a paragraph by its text · Since 2.6.0

In node version 2, **Block → Edit Paragraph** lets you find a paragraph by its words without entering an ID. Use a test document or an existing daily note. Add a plain line such as “Meet on Friday.” in Craft.

1. Connect **Manual Trigger** to the Craft node and choose **Block → Edit Paragraph**.
2. In **Craft Documents**, pick a shared **Document** by title or paste a Craft document link in the search box. In **Craft Daily Notes**, enter **Daily Note Date**, for example `today` or a date in `YYYY-MM-DD` format.
3. Search for “Friday” under **Paragraph**. The number before each line is its position on the page, counting headings and other blocks too. Check the position if two lines have the same text.
4. Enter the complete new line “Meet on Saturday.” under **New Text**. Keep **Write Changes** off and click **Execute step**. Compare `original`, `replacement` and `position`. Craft still says Friday.
5. Enable **Write Changes** and run the step again. Open the document and check the line. The node reports `written` as `true` after reading the change back. If the new text already matches, `written` stays `false`.

The picker shows top-level plain paragraphs with a known last change time. Tasks, lists, headings, formatted lines and content inside subpages are excluded. Use a single line without Markdown or spaces at the start and end.

Choose **Paragraph** again if you change documents or dates, or if someone has edited the text since you picked it. Avoid concurrent edits while saving. [Try the example](07-development.md) · [Help with missing choices](06-troubleshooting.md)

## Insert text

1. Choose **Block → Insert** and enter “Next meeting on Friday” under **Markdown Content**. Plain text works.
2. Under **Insert Position**, select the start or end. In **Craft Documents** pick the document. In **Craft Daily Notes** enter the date.
3. Run the step once. Use **Block → Get** to check the content again.

For **Before Block** or **After Block**, enter the ID of an existing block under **Reference Block ID**. Drag its `id` field from the output of the previous step into the input.

> **Since 2.4.2** · When inserting or moving blocks, the node sends just the document, date or reference block required for the selected position. If a relative position fails on an earlier version, try the start or end.

To move content, enter the IDs of the blocks to move in **Block → Move → Block IDs** and select the destination under **Position**. **Block → Delete** removes the specified blocks. Both accept one ID, comma-separated IDs or a list such as `["block-1", "block-2"]`.

## Attach a file

1. Open **Output → Binary** on the previous step. Find the name of the field holding the file, for example `data`.
2. Choose **File → Upload** or **Block → Upload File**. Enter that field name under **Input Binary Field**.
3. Set **Position** to the start or end and supply a document or date. For **Before** or **After**, enter the neighboring block's **Sibling Block ID**.
4. Optionally enter `Minutes.pdf` under **File Name**. Check `blockId`, `assetUrl` and `fileName` in the output. Each incoming item uploads one file.

In 2.4.1, the file name only affects n8n output. From **2.4.2**, Craft file attachments use the chosen name or the original name if the field is empty. Plain text files use binary transfer. Images and videos keep their media presentation. Craft marks uploads as experimental.
