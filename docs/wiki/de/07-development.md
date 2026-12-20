# 07 · Workflow-Beispiele

Starte mit **Manual Trigger** und einer einzigen Eingabe. Verwende für Änderungen ein Testdokument, das du in Craft wieder öffnen kannst.

## Mit einer Vorlage starten · Ab 2.5.0

Die Vorlagen starten von Hand. Sie enthalten keine Zugangsdaten und schreiben mit den voreingestellten Optionen nichts nach Craft. Für die letzten beiden Vorlagen brauchst du das Paket 2.5.0 oder neuer.

| Vorlage | Was du auswählst | Was du nach dem Start siehst |
| --- | --- | --- |
| <a href="../../examples/craft-inbox.json" download>Aufgaben-Posteingang herunterladen</a> | Deine Verbindung für **Craft Daily Notes** | Die Liste `items` mit deinen Aufgaben. Funktioniert auch mit Paket 2.4.2. |
| <a href="../../examples/craft-document-by-link.json" download>Dokument per Link lesen</a> | Dieselbe Space-Verbindung in beiden Schritten und einen Dokumentlink unter **Document Link** | Der zweite Schritt liest das gefundene Dokument mit der ersten Inhaltsebene. |
| <a href="../../examples/craft-row-preview.json" download>Tabellenänderung vorschauen</a> | Eine Space-Verbindung, deine Tabelle und unter **Fields** den Titel und die gewünschten Werte | `changes` zeigt die Unterschiede. **Write Changes** bleibt aus. |

1. Speichere die gewünschte JSON-Datei. Falls du auf GitHub die Dateiansicht siehst, wähle **Download raw file**.
2. Erstelle in n8n einen leeren Workflow. Öffne oben rechts das Menü mit den drei Punkten und wähle [**Import JSON**](https://docs.n8n.io/build/manage-workflows/export-and-import/).
3. Wähle die Datei. Öffne jeden Craft-Schritt und wähle deine Verbindung. Ergänze die Angaben aus der Tabelle.
4. Klicke auf **Execute workflow** und prüfe die Ausgabe des letzten Schritts. Fehlt eine Aktion, prüfe [Paket und Version](08-releases.md).

## Vier neue Vorschauen · Ab 2.6.0

Für diese vier Vorlagen brauchst du das Paket 2.6.0 oder neuer. Importiere die Datei wie oben beschrieben und wähle eine **Craft Documents**-Verbindung für **All Documents (Space)**. Lass **Write Changes** beim ersten Lauf aus.

| Vorlage | So probierst du sie aus | Ergebnis |
| --- | --- | --- |
| <a href="../../examples/craft-project-preview.json" download>Ein Gartenprojekt planen</a> | Gib dem Projekt einen freien Titel. Passe den Einführungstext und die beiden Aufgaben an. | `taskCount` ist 2. Die Aufgaben sind für heute und morgen geplant. |
| <a href="../../examples/craft-restore-preview.json" download>Wiederherstellung prüfen</a> | Verschiebe ein eigenes leeres Testdokument in Craft in den Papierkorb. Wähle es unter **Document in Trash** aus. | Du siehst den Titel und das Ziel **Unsorted**. Das Dokument liegt weiterhin im Papierkorb. |
| <a href="../../examples/craft-sync-preview.json" download>Zwei Tabellenzeilen vergleichen</a> | Wähle eine leere Testtabelle mit Titelspalte **Plant** und Zahlenspalte **Count**. Bei anderen Spaltennamen passe die erste Zeile unter **Rows** an. | Für **Mint** und **Sage** siehst du zwei Vorschläge. Der Wert `written` ist `false`. |
| <a href="../../examples/craft-paragraph-preview.json" download>Absatz bearbeiten</a> | Schreibe „Meet on Friday.“ als normalen Absatz in ein Testdokument. Wähle das Dokument und den Absatz aus. | Du siehst „Meet on Friday.“ und den Vorschlag „Meet on Saturday.“ in der Ausgabe. |

Vor dem Speichern findest du die einzelnen Schritte unter [Projekte und Papierkorb](02-connections.md), [Tabellen abgleichen](04-collections.md) und [Absätze bearbeiten](05-blocks-files.md).

## Ordner und Tabellen planen · Ab 2.7.0

Diese vier Vorlagen benötigen Node-Version 2 und Paket 2.7.0 oder neuer. Importiere die Datei wie oben beschrieben. Lass **Write Changes** aus und prüfe nach dem Start, ob `preview` auf `true` und `written` auf `false` steht.

| Vorlage | So probierst du sie aus | Ergebnis |
| --- | --- | --- |
| <a href="../../examples/craft-folder-preview.json" download>Ordner planen</a> | Wähle **All Documents (Space)**. Falls **Kitchen garden** schon existiert, ändere **Folder Name**. | `path` zeigt den geplanten Ordner auf der obersten Ebene. |
| <a href="../../examples/craft-collection-create-preview.json" download>Tabelle im Dokument planen</a> | Wähle eine Space-Verbindung und ein Testdokument ohne Tabelle namens **Herbs**. | **Herbs** erscheint in der Vorschau am Ende des Dokuments. **Plant** ist die Titelspalte. |
| <a href="../../examples/craft-daily-collection-preview.json" download>Tabelle in der Tagesnotiz planen</a> | Wähle die Verbindung für **Craft Daily Notes**. Öffne in Craft eine vorhandene Tagesnotiz und trage ihr Datum unter **Daily Note Date** ein. | `date` zeigt den gewählten Tag. Die Tabelle ist für den Anfang der Notiz vorgesehen. |
| <a href="../../examples/craft-choices-preview.json" download>Checkboxen und Mehrfachauswahl vergleichen</a> | Wähle die leere Tabelle **Herbs** aus dem Dokumentbeispiel. Ihr Feld **Season** ist eine Mehrfachauswahl. | Für **Mint** siehst du zwei Jahreszeiten und ein Häkchen, für **Sage** eine Jahreszeit und kein Häkchen. Die Vorschau legt keine Zeilen an. |

Die beiden Tabellen enthalten die Zusatzspalten **Count**, **Season** und **In stock**. Im Dokument erlaubt **Season** mehrere Werte, in der Tagesnotiz einen. Für das vierte Beispiel speichere die leere Tabelle aus dem Dokumentbeispiel einmal in deinem Testdokument. Schalte danach **Write Changes** wieder aus. Mehr dazu unter [Ordner](02-connections.md) und [Tabellen](04-collections.md).

## Space und Inhalte prüfen · Noch nicht veröffentlicht

Diese fünf Vorlagen benötigen Node-Version 2 mit den neuen Aktionen. In Paket 2.7.0 fehlen sie noch. Importiere die Datei wie oben beschrieben und wähle die passende Verbindung. Keine Vorlage schreibt mit ihren Voreinstellungen nach Craft.

| Vorlage | So probierst du sie aus | Ergebnis |
| --- | --- | --- |
| <a href="../../examples/craft-space-check.json" download>Space und Datum prüfen</a> | Wähle deine Verbindung für **Craft Documents** und starte den Workflow. | `spaceName` und `today` zeigen dir den Space und das dortige Datum. |
| <a href="../../examples/craft-content-preview.json" download>Picknick planen</a> | Wähle ein freigegebenes Testdokument. | Vier Zeilen mit Überschrift, Datum, Listenpunkt und Aufgabe erscheinen unter `lines`. |
| <a href="../../examples/craft-daily-content-preview.json" download>Morgenliste planen</a> | Wähle **Craft Daily Notes** und einen Tag mit vorhandener Notiz. | Eine Überschrift mit zwei Aufgaben würde am Anfang stehen. |
| <a href="../../examples/craft-comment-preview.json" download>Kommentar prüfen</a> | Wähle ein Dokument und unter **Selected Text** eine Überschrift. | `text` und `comment` zeigen dir die Überschrift und die Frage vor dem Senden. |
| <a href="../../examples/craft-move-preview.json" download>Absatz verschieben</a> | Wähle einen einfachen Absatz und eine andere Überschrift im selben Dokument. | `originalPosition` und `newPosition` zeigen die bisherige und die geplante Stelle. |

Bei den neuen Vorlagen für Dokumente ist **Selected Documents** voreingestellt. Wähle bei einer Space-Verbindung **All Documents (Space)**. Lass **Write Changes** aus, bis du das Ziel und den Inhalt kontrolliert hast. [Schritt für Schritt](05-blocks-files.md)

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

## Den Lagerbestand abgleichen · Ab 2.5.0

1. Erstelle eine Test-Collection mit dem Titel **Produkt**, der Textspalte **Artikelnummer** und der Zahlenspalte **Bestand**. Trage eine Zeile mit **Laterne**, **L-007** und **3** ein.
2. Verbinde **Manual Trigger** mit **Craft Documents → Collection → Add or Update Item**. Wähle diese Tabelle und **Artikelnummer** zum Abgleich. Trage unter **Fields** dieselben Angaben ein und setze **Bestand** auf **5**.
3. Lass **Write Changes** aus. Unter `changes` sollte nur der Bestand von 3 auf 5 wechseln. Siehst du `create`, prüfe Tabelle und Artikelnummer, bevor du speicherst.
4. Schalte **Write Changes** ein und starte den Workflow zweimal. Der erste Lauf aktualisiert die Zeile. Der zweite meldet `unchanged`.

Für mehrere Produkte schalte **Loop Over Items** mit **Batch Size** `1` vor den Craft-Node. Verbinde dessen **loop**-Ausgang mit dem Craft-Node und führe das Ergebnis zurück zum Eingang von **Loop Over Items**. Am **done**-Ausgang geht es nach dem letzten Produkt weiter.
