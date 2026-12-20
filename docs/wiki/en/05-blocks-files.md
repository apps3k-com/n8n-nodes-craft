# 05 · Blocks and files

A paragraph, heading or attachment is a block. Use **Block → Get** to read the content of a document or daily note and find the individual block IDs.

## Add content without looking up IDs · Unreleased

These steps need node version 2 with the new actions. Package 2.7.0 does not include them yet. Start with a test document or an existing daily note of your own. [Check the Space first](02-connections.md).

1. Connect **Manual Trigger** to **Craft Documents** or **Craft Daily Notes**. Choose **Block → Add Content**.
2. Pick a shared document under **Document**. For a daily note, enter the day under **Daily Note Date**. A fixed date such as `2027-05-03` still points to the same day tomorrow.
3. Leave **Position** at **End of Page** for a first try. To choose a specific spot, select **Before Selected Text** or **After Selected Text**. Under **Selected Text**, search for a few words from a heading or text line. Use the number beside each result to distinguish identical lines. It counts all blocks from the top, starting at one.
4. In **Content**, click **Add Line** for each line. Pick a **Style** and fill in **Text**. Try **Heading 2** with “Picnic”, **Paragraph** with “3 May 2027” and **Checklist Item** with “Pack a blanket”. Drag the lines into order.
5. Keep **Write Changes** off and click **Execute step**. Check `pageTitle` for the page name if Craft supplied one. Under `lines`, check the `style`, `position` and text of each line. `firstPosition` is the starting position. For a relative position, `relativeTo` shows the selected text. Nothing has changed in Craft yet.
6. If it looks right, turn on **Write Changes** and run with one input item. Open Craft to check the lines. `written` becomes `true` once the node reads them back. If the same sequence already occupies that spot, both `changed` and `written` stay `false`.

Add 1 to 20 lines. Use **Bullet Point** or **Numbered Item** for lists and **Quote** or **Callout** for emphasis. **Divider** needs no text. Only **Code Block** accepts multiple lines and offers a **Language** choice. Ordinary lines keep punctuation literal. Use **Block → Insert** for your own Markdown.

### Post a comment

Choose **Block → Add Comment** and the document or day. Search for “Picnic” under **Selected Text** and enter “Shall we meet at noon?” in **Comment**. Check `text` and `comment` in the preview. Turning on **Write Changes** and running again posts the comment. This can notify others. The node skips an identical comment on that line, even if somebody else posted it. Open Craft to remove a comment.

### Move or delete a paragraph

Use **Paragraph** to pick a standalone plain paragraph at the top level. **Selected Text** has a wider selection that includes headings. Both lists refer to the same page.

- With **Block → Move Paragraph**, choose the start, the end or a spot next to another line under **Position**. Compare `originalPosition` and `newPosition` before turning on **Write Changes**. A paragraph already in place stays there.
- With **Block → Delete Paragraph**, check `text` and `originalPosition` first. Turn on **Write Changes** and copy the entire `text` value into **Confirm Paragraph** exactly as shown. Then run the step again. The node refuses to delete paragraphs with comments or indented children.

Save when nobody else is editing the page. Select the line again if it has changed or the day has rolled over. A preview does not reserve a place. [Five templates](07-development.md) · [Troubleshooting](06-troubleshooting.md)

### Place an attachment or Markdown next to text

In **File → Upload** and **Block → Upload File**, use **Position** to choose **Before Selected Text** or **After Selected Text**. In **Block → Insert**, use **Insert Position**. Select the document or date, then search for “Picnic”. Placing a photo after that heading puts it directly below the heading when you run the step.

**These three actions write immediately.** They have no preview. Check the target first. Running the step again can add another copy of the file or text. The existing ID options are still available.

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
