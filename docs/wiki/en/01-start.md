# 01 · Quick start

Your first workflow reads data from Craft and leaves the content of your documents unchanged.

## Install the nodes

1. In n8n, open **Settings → Community nodes → Install**.
2. Enter `n8n-nodes-craft-apps3k`. Check the `-apps3k` ending as several Craft packages exist.
3. Review the notices from n8n and confirm installation.

If the menu is missing, ask your n8n administrator to check [community node installation](https://docs.n8n.io/integrations/community-nodes/installation/gui-install/).

## Run your first workflow

1. Create a workflow. Choose **Manual Trigger** so you control when it runs.
2. Use the plus button to add **Craft Documents** or **Craft Daily Notes**.
3. Follow the setup guide for [documents](https://apps3k-com.github.io/n8n-nodes-craft/setup/documents/?lang=en) or [daily notes](https://apps3k-com.github.io/n8n-nodes-craft/setup/daily-notes/?lang=en).
4. For documents choose **Document → List**. For daily notes choose **Task → Get** with **Scope** set to **Inbox**.
5. Select **Execute step** and open **Output**. Look for the documents or tasks under `items`. An empty area can return an empty list.

[Choose your connection](02-connections.md) · [Troubleshooting](06-troubleshooting.md)
