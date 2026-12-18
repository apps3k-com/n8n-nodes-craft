# 07 · Workflow-Beispiele

Starte mit **Manual Trigger** und einer einzigen Eingabe. Verwende für Änderungen ein Testdokument, das du in Craft wieder öffnen kannst.

## Den Aufgaben-Posteingang prüfen

Manual Trigger → Craft Daily Notes

1. Wähle **Task → Get** und unter **Scope** die **Inbox**.
2. Klicke auf **Execute workflow**. Öffne die Ausgabe des Craft-Schritts.
3. Unter `items` siehst du die Aufgaben im Posteingang. Sind dort keine Aufgaben, kann die Liste leer sein.

## Einen Eintrag zur Tagesnotiz hinzufügen

Manual Trigger → Craft Daily Notes → Craft Daily Notes

1. Suche in Craft einen Tag aus, an dem du testen möchtest.
2. Setze im ersten Craft-Schritt **Block → Insert**, **Insert Position → End of Document** und **Target Date** auf das gewählte Datum. Trage unter **Markdown Content** den Text „Probe aus n8n“ ein.
3. Wähle im zweiten Craft-Schritt **Block → Get** und dasselbe Datum. Starte den Workflow einmal.
4. Prüfe, ob die Probe in der zweiten Ausgabe und in Craft zu sehen ist. Bei jedem weiteren Start kommt ein neuer Eintrag hinzu.

## Eine Tabellenzeile korrigieren

Manual Trigger → Craft Documents → Craft Documents

1. Wähle **Collection → Update Items**, die Testtabelle und **Item Selection → Select Item**. Wähle genau eine Zeile und ändere ein Textfeld.
2. Wähle im nächsten Schritt **Collection → Get Items** und dieselbe Tabelle.
3. Prüfe, ob der neue Text in der richtigen Zeile steht. Für eine wiederholte Ausführung kannst du die Zeilenkennung über **Map Item ID** zuordnen.

Weitere Anleitungen findest du unter [Aufgaben](03-tasks.md), [Collections](04-collections.md) und [Dateien hochladen](05-blocks-files.md).
