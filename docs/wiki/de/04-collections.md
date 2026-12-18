# 04 · Collections

Eine Collection ist eine Tabelle in einem Craft-Dokument. Jede Zeile ist ein Eintrag, jede Spalte ein Feld. Die Nodes können mit einer vorhandenen Tabelle arbeiten.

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

## Erst vergleichen, dann speichern · Noch nicht veröffentlicht

Mit **Collection → Add or Update Item** in Node-Version 2 kannst du eine Zeile anlegen oder wiederfinden, ohne ihre interne Kennung zu kennen. Beide Nodes unterstützen die Aktion. Die gewählte Verbindung braucht Lesezugriff auf die Tabelle und zum Speichern zusätzlich Schreibzugriff.

1. Wähle eine Collection. Wähle unter **Match Column Name or ID** den Titel oder eine Text- oder Zahlenspalte mit eindeutigen Werten. Bei Produkten eignet sich die Artikelnummer.
2. Fülle unter **Fields** immer den Titel und die gewählte Spalte aus. Für eine neue Zeile braucht Craft beides. Gib weitere Werte nur für Spalten an, die du ändern möchtest.
3. Lass **Write Changes** aus und führe den Schritt aus. Im Ergebnis bedeutet `create` eine neue Zeile, `update` eine Änderung und `unchanged` gleiche Werte. Unter `changes` siehst du die betroffenen Spalten mit altem und neuem Wert.
4. Prüfe die Vorschau. Schalte **Write Changes** ein und führe den Schritt erneut aus. Der Node liest die Tabelle noch einmal. Nur bei `written: true` wurde etwas gespeichert. Mit `itemId` kannst du die Zeile später wiederverwenden.

Text wird ohne Leerzeichen am Anfang und Ende verglichen. Groß- und Kleinschreibung zählt. Für Artikelnummern wie `007` eignet sich eine Textspalte. Leere Felder lassen bestehende Werte stehen. Bei mehreren Treffern stoppt der Node. Bereinige die doppelten Werte oder wähle eine andere Spalte. Für Verknüpfungen verwende **Add Items** oder **Update Items**.

Verarbeite beim Schreiben genau eine Eingabe pro Durchlauf. Nutze dafür [Loop Over Items](07-development.md) mit **Batch Size** `1`. Der Vergleich liest alle Zeilen ohne Unterinhalte. Gleichzeitige Läufe für denselben Schlüssel können zwischen Lesen und Speichern doppelte Zeilen erzeugen. Prüfe nach einem Verbindungsabbruch zuerst den Tabelleninhalt.

## Zeilen löschen

**Delete Items** erwartet in **Item IDs** die Kennungen der Zeilen. Du findest sie unter **Get Items**. Nutze eine einzelne Kennung, mehrere mit Kommas oder eine Liste wie `["item-1", "item-2"]`. Prüfe vor dem Löschen sowohl die Tabelle als auch die Zeilen.
