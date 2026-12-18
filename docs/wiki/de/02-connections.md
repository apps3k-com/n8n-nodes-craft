# 02 · Verbindungen und Nodes

Der Zugriff hängt von deiner Verbindung in Craft ab. Wähle in n8n denselben Bereich. Wer nur ein Projekt bearbeitet, kann die Freigabe auf dessen Dokumente beschränken.

## Einzelne Dokumente

Wähle in [Craft Documents](https://apps3k-com.github.io/n8n-nodes-craft/setup/documents/?lang=de) unter **Connection Scope** den Eintrag **Selected Documents**. Gib in Craft jedes benötigte Dokument frei. So kannst du darin suchen, Text ergänzen, Dateien hochladen und Tabellen bearbeiten.

## Ganzer Space

Mit **All Documents (Space)** und einer passenden Craft-Verbindung kannst du in Node-Version 2 zusätzlich Ordner auflisten, Dokumente anlegen und verschieben sowie [Aufgaben](03-tasks.md) verwalten.

- **Document → Create** legt ein Dokument an. Gib einen Titel ein und wähle unter **Destination** einen Ordner, **Unsorted** oder **Templates**.
- **Document → Delete** verschiebt das Dokument in den Papierkorb. Unter **Document → List → Location → Trash** findest du dessen Kennung. Mit **Move** kannst du es über **ID** wieder in einen Ordner verschieben.
- **From List** sucht nach Namen. Unter **By ID** kannst du die Kennung aus einem früheren Schritt einsetzen. Bei gleichen Titeln hilft die Kennung, das richtige Dokument zu treffen.

> **Ab 2.4.2** · Die Dokumentauswahl blendet den Papierkorb aus. **List → All Locations** kann weiterhin Einträge aus dem Papierkorb enthalten. Prüfe deshalb das Ziel vor einem Schreibvorgang.

## Tagesnotizen

Mit [Craft Daily Notes](https://apps3k-com.github.io/n8n-nodes-craft/setup/daily-notes/?lang=de) erreichst du Notizen über ein Datum. Verwende etwa `today`, `tomorrow`, `yesterday` oder ein festes Datum wie `2026-09-10`. Für Tagesnotizen gibt es einen eigenen Zugang.

## Suche eingrenzen

In **Search → Search Across Documents** kannst du unter **Filter by Documents** die Dokumentkennungen aus **Document → List** einsetzen. **Include** sucht nur in diesen Dokumenten. **Exclude** soll sie auslassen.

> **Ab 2.4.2** · In Version 2.4.1 kann **Exclude** bei einem ganzen Space gerade die unerwünschten Treffer liefern. Nutze dort vorerst **Include** mit den gewünschten Dokumenten. Mit der Korrektur entfernt n8n ausgeschlossene Treffer aus den bis zu 20 Ergebnissen von Craft. Die Liste kann dadurch kürzer sein. **Include Matching Blocks** liefert auf Wunsch zusätzlich die gefundenen Blöcke mit ihren Kennungen.

## Ein Dokument per Link finden

> **Noch nicht veröffentlicht · Node-Version 2** · Für **Selected Documents** und **All Documents (Space)**.

1. Öffne das Dokument in Craft. Kopiere seinen Dokumentlink aus der App oder die Adresse aus dem Webeditor.
2. Füge den Link im Suchfeld unter **From List** ein. Wähle den angezeigten Titel aus.
3. Kommt der Link aus einem vorherigen Schritt, wähle **Document → Find by Link** und ziehe das Feld mit dem Link auf **Document Link**. Klicke auf **Execute step**. Prüfe `title` und verwende im nächsten Schritt **By ID** mit dem zurückgegebenen Feld `id`.

Der Text am Ende der Adresse kann sich von der benötigten Kennung unterscheiden. Der Node gleicht den Link mit den Dokumenten deiner Verbindung ab. Öffentliche Freigabelinks und Links zu einzelnen Absätzen funktionieren hier nicht. Bei fehlendem Treffer prüfe die Freigabe und den Papierkorb oder suche nach dem Titel.

## Dokumente nach Datum auswählen

> **Noch nicht veröffentlicht · All Documents (Space)**

Wähle **Document → List** und schalte **Hide Trash** ein, wenn du nur vorhandene Dokumente weitergeben möchtest. Unter **Date Filters → Add Date Filter** schränkt **Created From** das Erstellungsdatum und **Last Modified From** die letzte Änderung ein. Die Felder mit **Through** setzen jeweils das Enddatum. Beide Grenztage zählen mit.

Für die heutige Tagesnotiz wähle **Location → Daily Notes** und trage in **Daily Note From** und **Daily Note Through** jeweils `today` ein. Wenn es noch keine Notiz gibt, bleibt die Liste leer. Zum Prüfen des Papierkorbs wählst du weiterhin **Location → Trash**.
