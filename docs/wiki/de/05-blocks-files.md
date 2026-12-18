# 05 · Blöcke und Dateien

Ein Block ist zum Beispiel ein Absatz, eine Überschrift oder ein Anhang. Mit **Block → Get** liest du den Inhalt eines Dokuments oder einer Tagesnotiz und findest die Kennungen der einzelnen Blöcke.

## Text einfügen

1. Wähle **Block → Insert** und gib unter **Markdown Content** etwa „Nächster Termin am Freitag“ ein. Einfacher Text reicht.
2. Unter **Insert Position** wählst du den Anfang oder das Ende. Gib in **Craft Documents** das Dokument an, in **Craft Daily Notes** das Datum.
3. Führe den Schritt einmal aus. Lies den Inhalt mit **Block → Get** erneut.

Für **Before Block** oder **After Block** brauchst du die Kennung des bestehenden Blocks unter **Reference Block ID**. Ziehe dafür dessen Feld `id` aus der Ausgabe des vorherigen Schritts in das Eingabefeld.

> **In Vorbereitung** · Beim Einfügen und Verschieben sendet der Node je nach Position nur Dokument, Datum oder Referenzblock. Bei älteren Versionen können relative Positionen fehlschlagen. Verwende dann Anfang oder Ende.

Zum Verschieben gibst du in **Block → Move → Block IDs** die zu verschiebenden Blöcke an und wählst unter **Position** das Ziel. **Block → Delete** löscht die angegebenen Blöcke. Beide Felder akzeptieren eine Kennung, mehrere mit Kommas oder eine Liste wie `["block-1", "block-2"]`.

## Eine Datei anhängen

1. Öffne beim vorherigen Schritt **Output → Binary**. Merke dir den Namen des Feldes mit der Datei, zum Beispiel `data`.
2. Wähle **File → Upload** oder **Block → Upload File**. Trage unter **Input Binary Field** genau diesen Feldnamen ein.
3. Wähle unter **Position** Anfang oder Ende mit Dokument bzw. Datum. Für **Before** oder **After** gibst du die **Sibling Block ID** des Nachbarblocks an.
4. Optional kannst du unter **File Name** etwa `Protokoll.pdf` eintragen. Prüfe danach `blockId`, `assetUrl` und `fileName` in der Ausgabe. Pro Eingabe wird eine Datei hochgeladen.

In 2.4.1 gilt der Dateiname nur für die n8n-Ausgabe. **In Vorbereitung** ist die Übergabe an Craft für Anhänge. Ohne Eingabe übernimmt der Node den ursprünglichen Namen. Textdateien werden als Binärdaten übertragen. Bilder und Videos behalten ihre medientypische Darstellung. Craft kennzeichnet den Upload als experimentell.
