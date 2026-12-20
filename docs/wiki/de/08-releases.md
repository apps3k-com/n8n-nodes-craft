# 08 · Versionen und Updates

Unter **Settings → Community nodes** siehst du die installierte Paketversion. Vergleiche sie mit [dem Paket auf npm](https://www.npmjs.com/package/n8n-nodes-craft-apps3k). Eine neue Anleitung bedeutet nicht automatisch, dass die zugehörigen Felder schon in deinem n8n verfügbar sind.

## Noch nicht veröffentlicht

- In Node-Version 2 zeigen beide Nodes mit [Connection → Get Info](02-connections.md) den verbundenen Space und das Datum vor Ort.
- [Add Content, Add Comment, Move Paragraph und Delete Paragraph](05-blocks-files.md) bieten eine Vorschau. Zum Löschen musst du den Absatztext bestätigen. Die [fünf neuen Vorlagen](07-development.md) ändern mit den Voreinstellungen nichts in Craft.
- Beim Einfügen von Markdown und beim Hochladen von Dateien kannst du die Position über eine Textzeile wählen. Diese Aktionen schreiben weiterhin sofort.
- Bestehende Workflows, Verbindungen und Kennungen bleiben gültig. Du musst nichts umstellen. In Paket 2.7.0 fehlen die neuen Aktionen noch.

## 2.7.0 · 20. Dezember 2026

- In **Craft Documents** mit Space-Zugriff kannst du [Ordner anlegen, verschieben und leere Ordner löschen](02-connections.md). Zum Löschen musst du den vollständigen Pfad bestätigen.
- In beiden Nodes kannst du [Tabellen mit eigenen Spalten erstellen](04-collections.md). Wähle dafür ein Dokument oder eine vorhandene Tagesnotiz.
- **Sync Items** vergleicht auch Checkboxen und Mehrfachauswahlen. Die Reihenfolge der ausgewählten Optionen spielt keine Rolle. Meldet Craft eine unvollständige Liste, stoppt der Vergleich.
- Die [vier neuen Vorlagen](07-development.md) zeigen dir das Ergebnis vor dem Speichern. Alle neuen Aktionen starten mit ausgeschaltetem **Write Changes** und erfordern zum Speichern eine einzelne Eingabe. Bestehende Workflows und Verbindungen bleiben unverändert.

## 2.6.1 · 19. Dezember 2026

Die KI in n8n erhält für Node-Version 2 die vollständige Liste der Aktionen und die passenden Auswahlfelder. Dazu gehören **Create Project**, **Restore From Trash**, **Sync Items** und **Edit Paragraph**. [So prüfst du eine Projektvorschau](06-troubleshooting.md). Node-Version 1 behält ihre bisherigen Aktionen und Kennungen. Du kannst bestehende Workflows und Zugänge weiterverwenden.

## 2.6.0 · 19. Dezember 2026

Die vier neuen Aktionen findest du in Node-Version 2. Bestehende Workflows kannst du weiterverwenden. Alle [vier neuen Vorlagen](07-development.md) starten mit **Write Changes** aus.

- [Ein Projekt anlegen](02-connections.md) mit Text und bis zu 20 Aufgaben. Prüfe Titel, Ziel und Termine vor dem Speichern.
- [Ein Dokument aus dem Papierkorb holen](02-connections.md) und das Ziel selbst wählen. Die Ordnerauswahl lässt den reservierten Bereich für Tagesnotizen aus.
- [Mehrere Tabellenzeilen abgleichen](04-collections.md) mit Dezimalkomma oder Dezimalpunkt. Die Vorschau zeigt für jede Zeile, was sich ändert. Standardmäßig kannst du bis zu zehn Änderungen pro Lauf speichern.
- [Einen Absatz bearbeiten](05-blocks-files.md). Wähle in einem Dokument oder einer Tagesnotiz den Absatz nach Text und Position aus. Die Vorschau zeigt beide Textfassungen.

## 2.5.0 · 18. Dezember 2026

Aktualisiere das Paket unter **Settings → Community nodes**. Füge zum Ausprobieren einen neuen Craft-Node hinzu. Bestehende Nodes der Version 1 behalten ihre bisherigen Felder.

- [Dokumente per Link finden](02-connections.md) und im Space nach Erstellungsdatum, letzter Änderung oder Tag der Notiz filtern. **Hide Trash** blendet gelöschte Dokumente aus.
- [Aufgaben wiederholen](03-tasks.md), Erinnerungen einstellen und einzelne Termine entfernen. Node-Version 2 prüft Datumsangaben vor dem Senden.
- [Tabellenzeilen abgleichen](04-collections.md) und vor dem Speichern die Änderungen prüfen. Bei mehreren Treffern stoppt der Node. [Beispiel mit Lagerbestand](07-development.md).
- [Tabellenansichten verwalten](04-collections.md). Lege eine Tabelle, Galerie oder ein Kanban-Board an, ändere den Namen oder aktiviere eine Ansicht. Zum Löschen einer inaktiven Ansicht ist eine Bestätigung nötig.
- [Drei Vorlagen für n8n](07-development.md) für den Aufgaben-Posteingang, das Lesen per Link und eine Vorschau für Tabellenänderungen. Die Vorlagen enthalten keine Zugangsdaten.

## 2.4.2 · 18. Dezember 2026

- Dokumentauswahl im Space ohne Einträge aus dem Papierkorb und **All** für die Aufgabenauswahl.
- Korrektes Ausschließen von Dokumenten in Suche und Collections. Die Suche kann vollständige Blöcke zurückgeben.
- Eindeutige Ziele beim Einfügen und Verschieben. Abgebrochene Aufgaben in Daily Notes verwenden den passenden Status.
- Dateinamen für Anhänge in Craft und zuverlässigere Übertragung von Textdateien.
- Direkte Hilfelinks zur Einrichtung für [Craft Documents](https://apps3k-com.github.io/n8n-nodes-craft/setup/documents/?lang=de) und [Craft Daily Notes](https://apps3k-com.github.io/n8n-nodes-craft/setup/daily-notes/?lang=de).

## 2.4.1 · 17. Dezember 2026

Beim Löschen und Verschieben funktionieren einzelne Kennungen, Ausdrücke und Listen. **Add Items** und **Update Items** senden die Option zum Erweitern von Auswahllisten nur bei Bedarf.

## 2.4.0 · 11. September 2026

Node-Version 2 bietet durchsuchbare Listen und den Zugriff auf einen ganzen Space. Gespeicherte Workflows können weiterhin Node-Version 1 mit den bisherigen Eingabefeldern verwenden.

## Vor dem Update

Sichere deine Workflows. Prüfe an einer Kopie zuerst einen Leseschritt und anschließend eine Änderung an Testdaten. Die Paketversion und die Version eines einzelnen Nodes sind zwei verschiedene Angaben.
