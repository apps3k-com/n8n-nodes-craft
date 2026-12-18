# 04 · Collections

Eine Collection ist eine Tabelle in einem Craft-Dokument. Jede Zeile ist ein Eintrag, jede Spalte ein Feld. Die Nodes können mit einer vorhandenen Tabelle arbeiten.

## Tabelle finden und lesen

1. Öffne in Craft eine Tabelle und prüfe, ob deine Verbindung auf das Dokument zugreifen darf.
2. Führe in n8n **Collection → List** aus. Unter **Collection → Get Items** wählst du die Tabelle und liest ihre Zeilen.
3. Mit **Get Schema** kannst du prüfen, welche Spalten und Auswahlmöglichkeiten die Tabelle hat.

> **In Vorbereitung** · Bei **List** im ganzen Space entfernt **Filter by Documents → Filter Mode → Exclude** Einträge aus den ausgeschlossenen Dokumenten. In Version 2.4.1 verwende stattdessen **Include** mit den gewünschten Dokumenten.

## Zeile hinzufügen oder ändern

1. Wähle **Add Items** für eine neue Zeile oder **Update Items** für eine vorhandene.
2. Wähle die Tabelle. Der Node lädt ihre Spalten, etwa Text, Zahlen, Datum und Auswahllisten. Du kannst direkt in die Felder schreiben.
3. Zum Ändern wähle in Node-Version 2 **Item Selection → Select Item** und die gewünschte Zeile. **Map Item ID** übernimmt die Kennung aus einem früheren Schritt.
4. Lass **Allow New Select Options** ausgeschaltet, wenn du vorhandene Optionen verwendest. Seit 2.4.1 sendet der Node die Einstellung nur, wenn du sie aktivierst.
5. Prüfe die Zeile mit **Get Items**. Wiederhole einen fehlgeschlagenen Schreibversuch erst, wenn du geprüft hast, ob die Zeile schon existiert.

Unter **Relations** wählst du eine Verknüpfungsspalte und anschließend die Zielzeilen. Dazu braucht die Verbindung Zugriff auf die andere Tabelle.

## Zeilen löschen

**Delete Items** erwartet in **Item IDs** die Kennungen der Zeilen. Du findest sie unter **Get Items**. Nutze eine einzelne Kennung, mehrere mit Kommas oder eine Liste wie `["item-1", "item-2"]`. Prüfe vor dem Löschen sowohl die Tabelle als auch die Zeilen.
