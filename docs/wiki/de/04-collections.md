# 04 · Collections

Eine Collection ist eine Tabelle in einem Craft-Dokument oder einer Tagesnotiz. Jede Zeile ist ein Eintrag, jede Spalte ein Feld.

## Eine Tabelle mit eigenen Spalten anlegen · Noch nicht veröffentlicht

Für **Collection → Create Collection** brauchst du die neue Fassung von Node-Version 2. Die Aktion fehlt noch in Paket 2.6.1. Starte mit einer der [beiden Tabellenvorlagen](07-development.md) oder mit **Manual Trigger** und einem Craft-Schritt.

1. Öffne **Craft Documents** und wähle unter **Document** ein freigegebenes Dokument über den Titel oder den eingefügten Craft-Link. Das funktioniert in **Selected Documents** und **All Documents (Space)**. In **Craft Daily Notes** gibst du unter **Daily Note Date** den Tag einer vorhandenen Notiz ein, etwa `2027-05-01`. Auch `today`, `yesterday` und `tomorrow` sind möglich.
2. Wähle **Position → End** für das Ende der Seite oder **Start** für den Anfang. Trage unter **Collection Name** den Namen `Herbs` ein. Nenne die **Title Column** `Plant`. Hier steht später der Name jeder Pflanze.
3. Unter **Extra Columns** fügt **Add Column** jeweils eine Spalte hinzu. Setze **Column Name** auf `Count` und **Column Type** auf **Number**. Ergänze `Season` als **Multiple Choice**. In der Tagesnotiz-Vorlage genügt **Single Choice** für genau eine Jahreszeit. Schreibe unter **Choices** die Werte `Spring`, `Summer` und `Autumn` jeweils in eine eigene Zeile. Für `In stock` wähle **Checkbox**.
4. Lass **Write Changes** aus und klicke auf **Execute step**. Prüfe Seite, `position`, `titleColumn` und `columns`. Mit `preview` auf `true` bleibt die Seite unverändert.
5. Wenn alles stimmt, schalte **Write Changes** ein und starte mit genau einer Eingabe. Bei Erfolg liefert der Schritt `written` mit `true` und eine `collectionId`. Öffne die Seite in Craft. Die Tabelle ist noch leer. Mit **Add Items** oder **Sync Items** kannst du jetzt Zeilen einfügen.

Die Titelspalte genügt für eine einfache Liste. Du kannst bis zu 20 weitere Spalten ergänzen. Zur Auswahl stehen **Text**, **Number**, **Date**, **URL**, **Email**, **Phone**, **Checkbox**, **Link to a Craft Block**, **Single Choice** und **Multiple Choice**. Bei beiden Auswahltypen steht jede Option in einer eigenen Zeile. Ein Komma bleibt Teil des Namens.

Jede Spalte braucht einen eigenen Namen. Eine gleichnamige Tabelle direkt auf der Seite stoppt den Lauf. Die Aktion ändert keine vorhandenen Tabellen und legt keine Beziehungen zwischen Tabellen an. Für eine tägliche Ausführung wechselt `today` mit dem Tag. Prüfe beim Testen mit einem festen Datum, welche Notiz du ausgewählt hast.

### Checkboxen und Mehrfachauswahl abgleichen · Noch nicht veröffentlicht

Wähle die neue Tabelle im Dokument in der [Vorlage für Checkboxen und Mehrfachauswahl](07-development.md) aus. Starte **Sync Items** mit ausgeschaltetem **Write Changes**. Für eine leere Tabelle meldet `summary` zwei neue Zeilen.

- Trage für **In stock** `Ja` oder `Nein` ein. Auch `Yes` und `No`, `Wahr` und `Falsch`, `true` und `false` sowie `1` und `0` funktionieren. Eine leere Zelle lässt das Häkchen unverändert.
- Schreibe für **Mint** unter **Season** die Werte `Spring` und `Summer` in zwei Zeilen **derselben Zelle** deiner Tabellenkalkulation. Kopiere anschließend den Bereich mit den Überschriften. Ein Komma trennt keine Optionen. Verwende genau die Schreibweise aus **Show Column Names**. Gib immer alle gewünschten Optionen an. Beim Speichern ersetzt die ausgefüllte Zelle die bisherige Auswahl.
- Bei einer Liste aus einem vorherigen Schritt kannst du Wahrheitswerte und eine Liste mit den ausgewählten Namen direkt übergeben. Eine leere Liste behält die bisherigen Werte bei.
- Prüfe unter `rows` die Änderungen. Wenn du sie speicherst und den Vergleich wiederholst, steht `unchanged` auf `2`. Auch eine andere Reihenfolge derselben Jahreszeiten führt zu keiner Änderung.

## Tabelle finden und lesen

1. Öffne in Craft eine Tabelle und prüfe, ob deine Verbindung auf das Dokument zugreifen darf.
2. Führe in n8n **Collection → List** aus. Unter **Collection → Get Items** wählst du die Tabelle und liest ihre Zeilen.
3. Mit **Get Schema** kannst du prüfen, welche Spalten und Auswahlmöglichkeiten die Tabelle hat.

> **Ab 2.4.2** · Bei **List** im ganzen Space entfernt **Filter by Documents → Filter Mode → Exclude** Einträge aus den ausgeschlossenen Dokumenten. In Version 2.4.1 verwende stattdessen **Include** mit den gewünschten Dokumenten.

## Zeile hinzufügen oder ändern

1. Wähle **Add Items** für eine neue Zeile oder **Update Items** für eine vorhandene.
2. Wähle die Tabelle. Der Node lädt ihre Spalten, etwa Text, Zahlen, Datum und Auswahllisten. Du kannst direkt in die Felder schreiben.
3. Zum Ändern wähle in Node-Version 2 **Item Selection → Select Item** und die gewünschte Zeile. **Map Item ID** übernimmt die Kennung aus einem früheren Schritt.
4. Lass **Allow New Select Options** ausgeschaltet, wenn du vorhandene Optionen verwendest. Seit 2.4.1 sendet der Node die Einstellung nur, wenn du sie aktivierst.
5. Prüfe die Zeile mit **Get Items**. Wiederhole einen fehlgeschlagenen Schreibversuch erst, wenn du geprüft hast, ob die Zeile schon existiert.

Unter **Relations** wählst du eine Verknüpfungsspalte und anschließend die Zielzeilen. Dazu braucht die Verbindung Zugriff auf die andere Tabelle.

## Erst vergleichen, dann speichern · Ab 2.5.0

Mit **Collection → Add or Update Item** in Node-Version 2 kannst du eine Zeile anlegen oder wiederfinden, ohne ihre interne Kennung zu kennen. Beide Nodes unterstützen die Aktion. Die gewählte Verbindung braucht Lesezugriff auf die Tabelle und zum Speichern zusätzlich Schreibzugriff.

1. Wähle eine Collection. Wähle unter **Match Column Name or ID** den Titel oder eine Text- oder Zahlenspalte mit eindeutigen Werten. Bei Produkten eignet sich die Artikelnummer.
2. Fülle unter **Fields** immer den Titel und die gewählte Spalte aus. Für eine neue Zeile braucht Craft beides. Gib weitere Werte nur für Spalten an, die du ändern möchtest.
3. Lass **Write Changes** aus und führe den Schritt aus. Im Ergebnis bedeutet `create` eine neue Zeile, `update` eine Änderung und `unchanged` gleiche Werte. Unter `changes` siehst du die betroffenen Spalten mit altem und neuem Wert.
4. Prüfe die Vorschau. Schalte **Write Changes** ein und führe den Schritt erneut aus. Der Node liest die Tabelle noch einmal. Nur bei `written: true` wurde etwas gespeichert. Mit `itemId` kannst du die Zeile später wiederverwenden.

Text wird ohne Leerzeichen am Anfang und Ende verglichen. Groß- und Kleinschreibung zählt. Für Artikelnummern wie `007` eignet sich eine Textspalte. Leere Felder lassen bestehende Werte stehen. Bei mehreren Treffern stoppt der Node. Bereinige die doppelten Werte oder wähle eine andere Spalte. Für Verknüpfungen verwende **Add Items** oder **Update Items**.

Verarbeite beim Schreiben genau eine Eingabe pro Durchlauf. Nutze dafür [Loop Over Items](07-development.md) mit **Batch Size** `1`. Der Vergleich liest alle Zeilen ohne Unterinhalte. Gleichzeitige Läufe für denselben Schlüssel können zwischen Lesen und Speichern doppelte Zeilen erzeugen. Prüfe nach einem Verbindungsabbruch zuerst den Tabelleninhalt.

## Mehrere Zeilen abgleichen · Ab 2.6.0

Mit **Collection → Sync Items** kannst du neue Zeilen anlegen und vorhandene Werte aktualisieren. Die Funktion gibt es in Node-Version 2 bei **Craft Documents** und **Craft Daily Notes** für Tabellen, die deine Verbindung erreicht.

### Zellen aus einer Tabelle kopieren

| Pflanze | Anzahl |
| --- | --- |
| Minze | 2 |
| Salbei | 4 |

1. Erstelle in Craft eine Testtabelle mit der Titelspalte **Pflanze** und einer Zahlenspalte **Anzahl**. Trage „Minze“ mit der Anzahl 1 ein.
2. Schließe **Manual Trigger** an, wähle **Sync Items** und die Testtabelle. Wähle **Row Source → Show Column Names** und klicke auf **Execute step**. Unter `header` findest du die passenden Überschriften. `columns` enthält auch erlaubte Auswahlwerte.
3. Lege in deiner Tabellenkalkulation den oben gezeigten Bereich an. Markiere alle sechs Zellen, kopiere sie und füge sie unter **Row Source → Paste Rows → Rows** ein. Beim Kopieren werden die Spalten durch Tabulatoren getrennt.

4. Wähle die Titelspalte unter **Match Column Name or ID**. Lass **Write Changes** aus und klicke **Execute step**. Unter `summary` sollten je eine Zeile bei `update` und `create` stehen. Unter `rows` siehst du die einzelnen Unterschiede. Für Minze ändert sich nur die Anzahl von 1 auf 2.
5. Prüfe das Ergebnis. Schalte **Write Changes** ein und starte erneut. Beide Zeilen sollten jetzt in Craft stehen. Ein weiterer Lauf mit denselben Werten ergibt zweimal `unchanged` und `written` bleibt `false`.

### Eine Liste aus einem vorherigen Schritt übernehmen

Liefert ein Schritt viele Einträge, füge zwischen diesem Schritt und **Sync Items** den n8n-Schritt **Aggregate** ein. Wähle **All Item Data (Into a Single List)** und trage unter **Put Output in Field** den Namen `data` ein. Bei **Sync Items** wählst du **List From Previous Step** und gibst unter **List Field** `data` ein. Die Feldnamen jedes Eintrags müssen den sichtbaren Spaltennamen entsprechen. Passe sie bei Bedarf mit **Edit Fields** an. Sende genau einen Eintrag mit dieser Liste.

### Was beim Speichern gilt

- Jede Zeile braucht einen Titel. Vergleiche Titel, Text oder Zahlen. Achte auf Groß- und Kleinschreibung bei Werten. „007“ bleibt in einer Textspalte erhalten. Doppelte Vergleichswerte in der Eingabe oder mehrere Treffer für eine Zeile stoppen den gesamten Abgleich.
- Paket 2.6.1 unterstützt Titel, Text, Zahlen und bestehende Einfachauswahlwerte. Die oben beschriebene Erweiterung ergänzt Checkboxen und Mehrfachauswahl. Lass andere Spalten weg. Leere Zellen behalten bisherige Werte. Die Node löscht keine Zeilen.
- Wähle unter **Decimal Separator** für `1,25` die Option **Comma (1,25)** und für `1.25` die Option **Point (1.25)**. Lass Tausendertrennzeichen weg. Bereits als Zahlen übergebene Werte bleiben unverändert.
- Bis zu 50 Datenzeilen und 100.000 Zeichen pro Liste. **Write Limit** zählt nur neue und geänderte Zeilen. Standard ist 10. Bei `withinLimit: false` wird nichts gespeichert. Teile die Liste auf oder erhöhe nach der Prüfung das Limit.
- Die Node vergleicht beim Speichern erneut und liest das Ergebnis zurück. Währenddessen sollte niemand dieselben Zeilen ändern. [Hilfe bei einem abgebrochenen Lauf](06-troubleshooting.md) · [Vorlage](07-development.md)

## Ansichten für dieselben Zeilen · Ab 2.5.0

Eine Ansicht legt fest, wie Craft die Tabelle darstellt. **List Views** zeigt die gespeicherten Ansichten. Die aktive erkennst du an `isActive`. Für die Tabellenzeilen selbst nutze **Get Items**. Die Sortierung und Filter einer Ansicht gelten für die Anzeige in Craft. Der Abruf in n8n liefert weiterhin die Zeilen der gesamten Tabelle.

Beide Nodes bieten diese Aktionen ab Node-Version 2 an. Wähle eine Verbindung mit Zugriff auf die Collection. Änderungen brauchen Schreibzugriff und betreffen die gespeicherte Ansicht in Craft.

1. Wähle **Collection → Create View**, dann deine Tabelle. Gib unter **View Name** einen freien Namen wie **Lieferungen** ein.
2. Unter **Layout** zeigt **Table** eine Tabelle, **Gallery** zeigt Karten und **Kanban** gruppiert Karten in Spalten. Wähle für Kanban unter **Group By Column Name or ID** zum Beispiel die Textspalte **Status**. Zahlenspalten kannst du zum Sortieren nutzen.
3. Optional kannst du unter **Sort By Column Name or ID** eine Spalte wählen. Aktiviere **Descending**, wenn der größte Wert zuerst erscheinen soll.
4. Prüfe mit **List Views** das Ergebnis. Wähle **Set Active View**, um die gespeicherte Ansicht für die Collection zu aktivieren. Mit **Rename View** änderst du nur den Namen.
5. Um eine Ansicht zu entfernen, wähle **Delete View**. Prüfe die Auswahl und aktiviere **Confirm Delete View**. Die Zeilen bleiben erhalten. Aktiviere vorher eine andere Ansicht. Die letzte Ansicht bleibt geschützt.

Falls der Name schon vergeben ist, prüfe zuerst **List Views**. Sende beim Ändern jeweils nur eine Eingabe. Über **From List** kannst du die gewünschte Ansicht nach ihrem Namen suchen.

## Zeilen löschen

**Delete Items** erwartet in **Item IDs** die Kennungen der Zeilen. Du findest sie unter **Get Items**. Nutze eine einzelne Kennung, mehrere mit Kommas oder eine Liste wie `["item-1", "item-2"]`. Prüfe vor dem Löschen sowohl die Tabelle als auch die Zeilen.
