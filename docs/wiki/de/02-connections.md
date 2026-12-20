# 02 · Verbindungen und Nodes

Der Zugriff hängt von deiner Verbindung in Craft ab. Wähle in n8n denselben Bereich. Wer nur ein Projekt bearbeitet, kann die Freigabe auf dessen Dokumente beschränken.

## Space und Datum prüfen · Noch nicht veröffentlicht

Wenn du mehrere Verbindungen hast, kannst du vor dem ersten Schreiben prüfen, wo der Schritt arbeitet. Dafür brauchst du Node-Version 2 mit dieser neuen Funktion. In Paket 2.7.0 fehlt sie noch.

1. Verbinde **Manual Trigger** mit **Craft Documents** oder **Craft Daily Notes** und wähle deine Verbindung.
2. Wähle **Connection → Get Info** und dann **Execute step**. In Craft wird nichts geändert.
3. Vergleiche `spaceName` mit dem Namen in Craft. Unter `timeZone` und `today` siehst du die Zeitzone und das heutige Datum des Space. `localTime` und `utcTime` zeigen die Uhrzeit vor Ort und in UTC.

Wenn der Name nicht stimmt, wechsle die Verbindung und prüfe erneut. Die Anzeige sagt dir, welchen Space du erreichst. Welche Dokumente du lesen und wo du schreiben darfst, hängt von der Freigabe in Craft ab. Für einen festen Tag kannst du `today` aus der Ausgabe auf **Daily Note Date** im nächsten Schritt ziehen. Verwende dafür denselben Space. [Beispiel herunterladen](07-development.md)

## Einzelne Dokumente

Wähle in [Craft Documents](https://apps3k-com.github.io/n8n-nodes-craft/setup/documents/?lang=de) unter **Connection Scope** den Eintrag **Selected Documents**. Gib in Craft jedes benötigte Dokument frei. So kannst du darin suchen, Text ergänzen, Dateien hochladen und Tabellen bearbeiten.

## Ganzer Space

Mit **All Documents (Space)** und einer passenden Craft-Verbindung kannst du in Node-Version 2 zusätzlich Ordner auflisten, Dokumente anlegen und verschieben sowie [Aufgaben](03-tasks.md) verwalten.

- **Document → Create** legt ein Dokument an. Gib einen Titel ein und wähle unter **Destination** einen Ordner, **Unsorted** oder **Templates**.
- **Document → Delete** verschiebt das Dokument in den Papierkorb. Unter **Document → List → Location → Trash** findest du dessen Kennung. Mit **Move** kannst du es über **ID** wieder in einen Ordner verschieben.
- **From List** sucht nach Namen. Unter **By ID** kannst du die Kennung aus einem früheren Schritt einsetzen. Bei gleichen Titeln hilft die Kennung, das richtige Dokument zu treffen.

> **Ab 2.4.2** · Die Dokumentauswahl blendet den Papierkorb aus. **List → All Locations** kann weiterhin Einträge aus dem Papierkorb enthalten. Prüfe deshalb das Ziel vor einem Schreibvorgang.

## Ordner anlegen, verschieben und entfernen · Ab 2.7.0

Nutze **Craft Documents** in Node-Version 2 mit **All Documents (Space)**. Du brauchst Paket 2.7.0 oder neuer. Starte mit **Manual Trigger** und einer Eingabe. In der [Ordner-Vorlage](07-development.md) ist **Write Changes** ausgeschaltet.

1. Wähle **Folder → Create**. Gib unter **Folder Name** den Namen `Garten` ein. **Destination → Top Level** legt ihn auf der obersten Ebene an.
2. Klicke auf **Execute step**. In der Ausgabe steht unter `path` der geplante Pfad. `preview` ist `true` und `written` ist `false`. Existiert dort schon ein Ordner dieses Namens, wähle einen anderen Namen.
3. Stimmt das Ziel, schalte **Write Changes** ein und starte den Schritt einmal. Prüfe `written` und öffne den Ordner in Craft. Schalte **Write Changes** wieder aus.
4. Für einen Unterordner gib `Kräuter` ein. Wähle **Inside a Folder** und suche unter **Parent Folder** nach `Garten`. Prüfe vor dem Speichern, ob `path` jetzt `Garten / Kräuter` zeigt.

### Einen Ordner verschieben

Mit **Folder → Move** wählst du unter **Folder to Move** einen Ordner aus. Vergleiche `sourcePath` mit `path`. Alle Dokumente und Unterordner ziehen mit um. Als Ziel stehen die oberste Ebene und andere Ordner zur Wahl. Den Ordner selbst und seine Unterordner kannst du nicht als Ziel verwenden. Steht `unchanged` auf `true`, ist der Ordner schon dort. Dann wird nichts verschoben.

### Einen leeren Ordner löschen

Wähle **Folder → Delete Empty Folder** und suche unter **Empty Folder** nach dem vollständigen Pfad. Die Liste zeigt nur Ordner ohne Dokumente und Unterordner. Führe erst die Vorschau aus. Wenn du sicher bist, schalte **Write Changes** ein und gib unter **Confirm Folder Path** den Wert aus `path` einschließlich der Leerzeichen um `/` ein. Starte den Schritt genau einmal.

Die Node prüft den Inhalt und den Pfad vor dem Löschen erneut. Craft sperrt den Ordner währenddessen nicht. Lösche ihn nur, wenn niemand darin arbeitet. Verlasse dich beim Löschen von Ordnern nicht auf eine Wiederherstellung aus dem Papierkorb.

## Tagesnotizen

Mit [Craft Daily Notes](https://apps3k-com.github.io/n8n-nodes-craft/setup/daily-notes/?lang=de) erreichst du Notizen über ein Datum. Verwende etwa `today`, `tomorrow`, `yesterday` oder ein festes Datum wie `2026-09-10`. Für Tagesnotizen gibt es einen eigenen Zugang.

## Suche eingrenzen

In **Search → Search Across Documents** kannst du unter **Filter by Documents** die Dokumentkennungen aus **Document → List** einsetzen. **Include** sucht nur in diesen Dokumenten. **Exclude** soll sie auslassen.

> **Ab 2.4.2** · In Version 2.4.1 kann **Exclude** bei einem ganzen Space gerade die unerwünschten Treffer liefern. Nutze dort vorerst **Include** mit den gewünschten Dokumenten. Mit der Korrektur entfernt n8n ausgeschlossene Treffer aus den bis zu 20 Ergebnissen von Craft. Die Liste kann dadurch kürzer sein. **Include Matching Blocks** liefert auf Wunsch zusätzlich die gefundenen Blöcke mit ihren Kennungen.

## Ein Dokument per Link finden

> **Ab 2.5.0 · Node-Version 2** · Für **Selected Documents** und **All Documents (Space)**.

1. Öffne das Dokument in Craft. Kopiere seinen Dokumentlink aus der App oder die Adresse aus dem Webeditor.
2. Füge den Link im Suchfeld unter **From List** ein. Wähle den angezeigten Titel aus.
3. Kommt der Link aus einem vorherigen Schritt, wähle **Document → Find by Link** und ziehe das Feld mit dem Link auf **Document Link**. Klicke auf **Execute step**. Prüfe `title` und verwende im nächsten Schritt **By ID** mit dem zurückgegebenen Feld `id`.

Der Text am Ende der Adresse kann sich von der benötigten Kennung unterscheiden. Der Node gleicht den Link mit den Dokumenten deiner Verbindung ab. Öffentliche Freigabelinks und Links zu einzelnen Absätzen funktionieren hier nicht. Bei fehlendem Treffer prüfe die Freigabe und den Papierkorb oder suche nach dem Titel.

## Dokumente nach Datum auswählen

> **Ab 2.5.0 · All Documents (Space)**

Wähle **Document → List** und schalte **Hide Trash** ein, wenn du nur vorhandene Dokumente weitergeben möchtest. Unter **Date Filters → Add Date Filter** schränkt **Created From** das Erstellungsdatum und **Last Modified From** die letzte Änderung ein. Die Felder mit **Through** setzen jeweils das Enddatum. Beide Grenztage zählen mit.

Für die heutige Tagesnotiz wähle **Location → Daily Notes** und trage in **Daily Note From** und **Daily Note Through** jeweils `today` ein. Wenn es noch keine Notiz gibt, bleibt die Liste leer. Zum Prüfen des Papierkorbs wählst du weiterhin **Location → Trash**.

## Ein Projekt mit Aufgaben anlegen · Ab 2.6.0

Du brauchst Node-Version 2 und **Craft Documents → All Documents (Space)**. Schließe für den ersten Versuch nur einen **Manual Trigger** an. So erhält der Schritt genau eine Eingabe.

1. Wähle **Document → Create Project**. Gib unter **Title** einen noch freien Titel ein, zum Beispiel „Mein Küchengarten“. Wähle **Unsorted** oder unter **Folder** einen Ordner.
2. Schreibe unter **Introduction** ein Ziel. Mit **Add Task** ergänzt du bis zu 20 Aufgaben. Ein Einführungstext allein reicht ebenfalls.
3. Trage für „Samen bestellen“ unter **Schedule Date** `tomorrow` ein. Mit **Deadline Date** kannst du zusätzlich ein Fälligkeitsdatum setzen. Verwende ein Datum wie `2027-05-01` oder `today`, `tomorrow`, `yesterday`. Lasse beide Felder für eine undatierte Aufgabe leer.
4. Lass **Write Changes** aus und klicke **Execute step**. Prüfe Titel, Ziel, Text und Aufgaben in der Ausgabe. Bei einer Aufgabe siehst du `taskCount` mit dem Wert `1`. Bis hierhin wurde nichts angelegt.
5. Schalte **Write Changes** ein und führe den Schritt einmal aus. Öffne das Projekt in Craft. Die Ausgabe enthält die Kennung des Dokuments, der Textblöcke und der Aufgaben.

Ein aktives Dokument mit demselben Titel stoppt den Lauf im ganzen Space, auch in einem anderen Ordner. Groß- und Kleinschreibung spielen beim Titelvergleich keine Rolle. Führe für denselben Titel keine parallelen Läufe aus. Craft legt das Dokument an, fügt die Aufgaben hinzu und setzt die Einleitung darüber. [Was tun, wenn nur ein Teil angekommen ist?](06-troubleshooting.md)

## Aus dem Papierkorb wiederherstellen · Ab 2.6.0

1. Wähle mit derselben Space-Verbindung **Document → Restore From Trash**. Suche unter **Document in Trash** nach dem Titel. Vergleiche bei gleichen Namen den Zeitpunkt der letzten Änderung und die Kennung.
2. Wähle **Unsorted**, **Templates** oder **Folder** als neues Ziel. Der ursprüngliche Ordner wird nicht automatisch ermittelt.
3. Lass **Write Changes** aus und prüfe mit **Execute step** den Titel und den Zielpfad. Erst nach dem Einschalten und einem weiteren Lauf verschiebt Craft das Dokument.
4. Prüfe das Dokument am Ziel. Die Node kontrolliert, ob die Kennung dort auftaucht und aus dem Papierkorb verschwunden ist.

Die Auswahl enthält keine Tagesnotizen. Fehlt ein Eintrag, lade die Liste neu und prüfe den Papierkorb in Craft. [Vorlagen zum Ausprobieren](07-development.md)
