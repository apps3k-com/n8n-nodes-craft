# 05 · Blöcke und Dateien

Ein Block ist zum Beispiel ein Absatz, eine Überschrift oder ein Anhang. Mit **Block → Get** liest du den Inhalt eines Dokuments oder einer Tagesnotiz und findest die Kennungen der einzelnen Blöcke.

## Inhalte ohne Kennungen einfügen · Noch nicht veröffentlicht

Diese Schritte benötigen Node-Version 2 mit den neuen Aktionen. Paket 2.7.0 enthält sie noch nicht. Verwende für den ersten Versuch ein eigenes Testdokument oder eine vorhandene Tagesnotiz. [Prüfe zuerst den Space](02-connections.md).

1. Verbinde **Manual Trigger** mit **Craft Documents** oder **Craft Daily Notes**. Wähle **Block → Add Content**.
2. Wähle unter **Document** ein freigegebenes Dokument. Für eine Tagesnotiz gibst du unter **Daily Note Date** den Tag ein. Ein festes Datum wie `2027-05-03` bleibt auch morgen gleich.
3. Lass **Position** zunächst auf **End of Page**. Für eine bestimmte Stelle wähle **Before Selected Text** oder **After Selected Text**. Suche unter **Selected Text** nach ein paar Wörtern einer Überschrift oder Textzeile. Die Zahl vor dem Ergebnis hilft bei gleichen Texten. Sie zählt alle Blöcke von oben ab eins.
4. Klicke unter **Content** für jede Zeile auf **Add Line**. Wähle **Style** und gib den Inhalt unter **Text** ein. Für einen Ausflug passen **Heading 2** mit „Picknick“, **Paragraph** mit „3. Mai 2027“ und **Checklist Item** mit „Decke einpacken“. Ziehe die Zeilen in die gewünschte Reihenfolge.
5. Lass **Write Changes** aus und klicke **Execute step**. Prüfe unter `pageTitle` den Seitennamen, falls Craft ihn liefert. Unter `lines` findest du pro Zeile den Stil (`style`), die Stelle (`position`) und den Text. `firstPosition` ist die erste geplante Stelle. `relativeTo` zeigt bei einer relativen Position den ausgewählten Text. In Craft hat sich noch nichts geändert.
6. Stimmt alles, schalte **Write Changes** ein und starte mit genau einer Eingabe. Öffne Craft und prüfe die Zeilen. `written` wird erst nach dem erneuten Lesen `true`. Steht die gleiche Folge schon genau an dieser Stelle, bleiben `changed` und `written` auf `false`.

Du kannst 1 bis 20 Zeilen anlegen. **Bullet Point** und **Numbered Item** bilden Listen, **Quote** und **Callout** heben einen Hinweis hervor. **Divider** braucht keinen Text. Nur **Code Block** erlaubt mehrere Zeilen und bietet **Language**. Normale Zeilen übernehmen Satzzeichen wörtlich. Für selbst geschriebenes Markdown verwende **Block → Insert**.

### Einen Kommentar schreiben

Wähle **Block → Add Comment** und das Dokument oder den Tag. Suche unter **Selected Text** nach „Picknick“ und schreibe unter **Comment** etwa „Treffen wir uns um zwölf?“. Prüfe in der Vorschau `text` und `comment`. Erst mit **Write Changes** wird der Kommentar gesendet. Das kann andere Personen benachrichtigen. Ein identischer Kommentar an dieser Zeile wird übersprungen, auch wenn ihn jemand anderes geschrieben hat. Zum Entfernen öffne Craft.

### Einen Absatz verschieben oder löschen

Wähle unter **Paragraph** einen einfachen, einzeln stehenden Absatz auf der obersten Ebene. Die Auswahl für **Selected Text** ist größer und enthält auch Überschriften. Beide Listen beziehen sich auf dieselbe Seite.

- Mit **Block → Move Paragraph** wählst du unter **Position** den Anfang, das Ende oder eine Stelle bei einer anderen Zeile. Vergleiche `originalPosition` und `newPosition`. Schalte **Write Changes** erst danach ein. Ein Absatz am richtigen Platz bleibt dort.
- Mit **Block → Delete Paragraph** prüfst du zuerst `text` und `originalPosition`. Schalte **Write Changes** ein und kopiere den ganzen Wert aus `text` unverändert in **Confirm Paragraph**. Starte erst dann erneut. Absätze mit Kommentaren oder eingerückten Unterpunkten lassen sich auf diesem Weg nicht löschen.

Speichere nur, wenn niemand gleichzeitig an der Seite arbeitet. Nach einer Änderung oder einem Tageswechsel musst du die Zeile unter Umständen neu wählen. Die Vorschau reserviert keinen Platz. [Fünf Vorlagen](07-development.md) · [Hilfe bei Änderungen](06-troubleshooting.md)

### Einen Anhang oder Markdown an einer Textstelle platzieren

Bei **File → Upload** und **Block → Upload File** findest du unter **Position** die Auswahl **Before Selected Text** und **After Selected Text**. Bei **Block → Insert** heißt das Feld **Insert Position**. Wähle anschließend das Dokument oder den Tag und suche etwa nach „Picknick“. Ein Foto nach dieser Überschrift erscheint beim Ausführen direkt darunter.

**Diese drei Aktionen schreiben sofort.** Sie haben keine Vorschau. Prüfe die Stelle vor dem Start. Ein zweiter Lauf kann einen weiteren Anhang oder Text einfügen. Die bisherigen Optionen für Kennungen bleiben erhalten.

## Einen Absatz anhand des Textes ändern · Ab 2.6.0

Mit **Block → Edit Paragraph** in Node-Version 2 wählst du einen Absatz direkt aus dem Text aus. Du brauchst keine Kennung. Nutze zuerst ein eigenes Testdokument oder eine vorhandene Tagesnotiz und füge dort eine einzelne Zeile wie „Treffen am Freitag.“ als normalen Text ein.

1. Verbinde **Manual Trigger** mit dem Craft-Schritt und wähle **Block → Edit Paragraph**.
2. Wähle in **Craft Documents** unter **Document** das freigegebene Dokument. Du kannst nach dem Titel suchen oder einen Craft-Dokumentlink einfügen. Bei **Craft Daily Notes** gibst du unter **Daily Note Date** den Tag ein, zum Beispiel `today` oder ein Datum im Format `YYYY-MM-DD`.
3. Suche unter **Paragraph** nach „Freitag“. Vor dem Text steht die Position im Dokument. Dabei zählen auch Überschriften und andere Blöcke mit. Prüfe bei gleichem Wortlaut, an welcher Stelle der gewünschte Absatz steht.
4. Trage unter **New Text** die ganze neue Zeile „Treffen am Samstag.“ ein. Lass **Write Changes** aus und klicke **Execute step**. Vergleiche `original`, `replacement` und `position`. In Craft steht weiterhin Freitag.
5. Schalte **Write Changes** ein und starte erneut. Öffne das Dokument und prüfe die Zeile. Nach der Kontrolle in Craft meldet die Node `written` als `true`. Steht der neue Text bereits dort, bleibt `written` auf `false`.

Die Liste zeigt einfache Textabsätze auf der obersten Ebene mit bekanntem Änderungszeitpunkt. Aufgaben, Listen, Überschriften, formatierte Zeilen und Inhalte von Unterseiten bleiben außen vor. Nutze eine einzelne Zeile ohne Markdown und ohne Leerzeichen am Rand.

Wenn du den Absatz oder den Tag wechselst, wähle **Paragraph** erneut aus. Das gilt auch, wenn jemand den Text inzwischen bearbeitet hat. Vermeide gleichzeitige Änderungen während des Speicherns. [Zur Vorlage](07-development.md) · [Hilfe bei fehlender Auswahl](06-troubleshooting.md)

## Text einfügen

1. Wähle **Block → Insert** und gib unter **Markdown Content** etwa „Nächster Termin am Freitag“ ein. Einfacher Text reicht.
2. Unter **Insert Position** wählst du den Anfang oder das Ende. Gib in **Craft Documents** das Dokument an, in **Craft Daily Notes** das Datum.
3. Führe den Schritt einmal aus. Lies den Inhalt mit **Block → Get** erneut.

Für **Before Block** oder **After Block** brauchst du die Kennung des bestehenden Blocks unter **Reference Block ID**. Ziehe dafür dessen Feld `id` aus der Ausgabe des vorherigen Schritts in das Eingabefeld.

> **Ab 2.4.2** · Beim Einfügen und Verschieben sendet der Node je nach Position nur Dokument, Datum oder Referenzblock. Bei älteren Versionen können relative Positionen fehlschlagen. Verwende dann Anfang oder Ende.

Zum Verschieben gibst du in **Block → Move → Block IDs** die zu verschiebenden Blöcke an und wählst unter **Position** das Ziel. **Block → Delete** löscht die angegebenen Blöcke. Beide Felder akzeptieren eine Kennung, mehrere mit Kommas oder eine Liste wie `["block-1", "block-2"]`.

## Eine Datei anhängen

1. Öffne beim vorherigen Schritt **Output → Binary**. Merke dir den Namen des Feldes mit der Datei, zum Beispiel `data`.
2. Wähle **File → Upload** oder **Block → Upload File**. Trage unter **Input Binary Field** genau diesen Feldnamen ein.
3. Wähle unter **Position** Anfang oder Ende mit Dokument bzw. Datum. Für **Before** oder **After** gibst du die **Sibling Block ID** des Nachbarblocks an.
4. Optional kannst du unter **File Name** etwa `Protokoll.pdf` eintragen. Prüfe danach `blockId`, `assetUrl` und `fileName` in der Ausgabe. Pro Eingabe wird eine Datei hochgeladen.

In 2.4.1 gilt der Dateiname nur für die n8n-Ausgabe. Ab **2.4.2** erhalten auch Anhänge in Craft diesen Namen. Ohne Eingabe übernimmt der Node den ursprünglichen Namen. Textdateien werden als Binärdaten übertragen. Bilder und Videos behalten ihre medientypische Darstellung. Craft kennzeichnet den Upload als experimentell.
