# 05 · Blöcke und Dateien

Ein Block ist zum Beispiel ein Absatz, eine Überschrift oder ein Anhang. Mit **Block → Get** liest du den Inhalt eines Dokuments oder einer Tagesnotiz und findest die Kennungen der einzelnen Blöcke.

## Einen Absatz anhand des Textes ändern · Noch nicht veröffentlicht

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
