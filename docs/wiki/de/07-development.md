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

## Den Lagerbestand abgleichen · Noch nicht veröffentlicht

1. Erstelle eine Test-Collection mit dem Titel **Produkt**, der Textspalte **Artikelnummer** und der Zahlenspalte **Bestand**. Trage eine Zeile mit **Laterne**, **L-007** und **3** ein.
2. Verbinde **Manual Trigger** mit **Craft Documents → Collection → Add or Update Item**. Wähle diese Tabelle und **Artikelnummer** zum Abgleich. Trage unter **Fields** dieselben Angaben ein und setze **Bestand** auf **5**.
3. Lass **Write Changes** aus. Unter `changes` sollte nur der Bestand von 3 auf 5 wechseln. Siehst du `create`, prüfe Tabelle und Artikelnummer, bevor du speicherst.
4. Schalte **Write Changes** ein und starte den Workflow zweimal. Der erste Lauf aktualisiert die Zeile. Der zweite meldet `unchanged`.

Für mehrere Produkte schalte **Loop Over Items** mit **Batch Size** `1` vor den Craft-Node. Verbinde dessen **loop**-Ausgang mit dem Craft-Node und führe das Ergebnis zurück zum Eingang von **Loop Over Items**. Am **done**-Ausgang geht es nach dem letzten Produkt weiter.
