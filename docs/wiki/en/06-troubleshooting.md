# 06 · Troubleshooting

## The connection test fails

- Copy **API URL** and **API Key** from the same connection again. A public document link cannot serve as the API URL.
- Check whether you need the credential for [documents](https://apps3k-com.github.io/n8n-nodes-craft/setup/documents/?lang=en) or [daily notes](https://apps3k-com.github.io/n8n-nodes-craft/setup/daily-notes/?lang=en). Paste just the key in **API Key**.
- For **401**, verify the key. For **403**, check sharing and, if editing, write permissions. Save the credential again after each correction.

## The credential only asks for a URL

Check **Settings → Community nodes** for `n8n-nodes-craft-apps3k`. Another Craft package may register the same credential type with different fields. Check which workflows need a package before removing it. Never append the key to the URL.

## The list is empty or shows the wrong item

- Check which documents you shared in Craft. Choose the matching **Connection Scope** in n8n. Select the document again after changing the connection.
- **Inbox**, **Active** and **Logbook** can return different tasks. For tasks in a space document, try **Document** scope.
- For identical titles, compare the document IDs. In 2.4.1 use **Document → List → Trash** to see whether a target is in Trash.
- For missing table columns, run **Collection → Get Schema** and select the table again.

## A change is missing or appears twice

Check if the item is already in Craft. A write may have succeeded even if the request timed out. Use **Update** for existing content. For files, check the field name under **Binary** and the destination.

## An option is missing

Check [Versions and updates](08-releases.md). When asking for help, include the package version, node version, operation and a redacted error message. Remove keys, connection URLs, document content and personal data.
