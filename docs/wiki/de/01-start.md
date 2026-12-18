# 01 · Schnellstart

Dein erster Workflow liest Daten aus Craft. Dabei bleibt der Inhalt deiner Dokumente unverändert.

## Nodes installieren

1. Öffne in n8n **Settings → Community nodes → Install**.
2. Gib `n8n-nodes-craft-apps3k` ein. Achte auf die Endung `-apps3k`, denn es gibt mehrere Craft-Pakete.
3. Lies die Hinweise von n8n und bestätige die Installation.

Fehlt der Menüpunkt, kann die Person, die deine n8n-Instanz verwaltet, die [Installation von Community Nodes](https://docs.n8n.io/integrations/community-nodes/installation/gui-install/) prüfen.

## Den ersten Workflow starten

1. Erstelle einen Workflow. Wähle **Manual Trigger**, damit du ihn selbst startest.
2. Klicke auf das Plus und füge **Craft Documents** oder **Craft Daily Notes** hinzu.
3. Richte den Zugang für [Dokumente](https://apps3k-com.github.io/n8n-nodes-craft/setup/documents/?lang=de) oder [Tagesnotizen](https://apps3k-com.github.io/n8n-nodes-craft/setup/daily-notes/?lang=de) ein.
4. Wähle für Dokumente **Document → List**. Für Tagesnotizen nimm **Task → Get** und unter **Scope** die **Inbox**.
5. Klicke auf **Execute step** und öffne **Output**. Unter `items` findest du die Dokumente oder Aufgaben, die Craft zurückgibt. Eine leere Liste ist bei einem leeren Bereich normal.

[Weiter zu den Verbindungen](02-connections.md) · [Hilfe bei Fehlern](06-troubleshooting.md)
