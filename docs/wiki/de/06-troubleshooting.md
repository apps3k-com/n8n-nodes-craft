# 06 · Fehlerbehebung

## Die Textstelle fehlt oder der Schritt stoppt · Noch nicht veröffentlicht

Die neuen [Aktionen für Inhalte](05-blocks-files.md) benötigen Node-Version 2 mit diesen Funktionen. In 2.7.0 sind sie noch nicht verfügbar.

- **Falscher Tag oder falsche Seite** – Prüfe mit **Connection → Get Info** den Space und sein Datum. Wähle die vorhandene Notiz mit einem festen Datum oder öffne das Dokument in Craft und prüfe seine Freigabe.
- **Die Zeile fehlt** – Unter **Selected Text** kannst du auch eine Überschrift wählen. **Paragraph** zeigt einfache Absätze. Beide Listen brauchen einen Änderungszeitpunkt von Craft und überspringen eingerückte Zeilen. Stehen unter der gewählten Zeile Unterpunkte, wähle als Einfügestelle **Before Selected Text** bei der nächsten Überschrift.
- **Die Auswahl ist veraltet** – Schalte **Write Changes** aus und wähle die Zeile erneut. Prüfe bei gleichem Text die Position. Das gilt auch nach dem Verschieben eines Absatzes.
- **Nichts gespeichert** – Steht `preview` auf `true`, hast du nur den Plan gesehen. Bei `changed` gleich `false` steht der Absatz oder die Zeilenfolge schon an dieser Stelle oder der gleiche Kommentar ist bereits vorhanden.
- **Speichern unklar** – Öffne die Seite in Craft und vergleiche Reihenfolge, Dateien und Kommentare, bevor du den Schritt wiederholst. Eine unterbrochene Bestätigung kann auch nach erfolgreichem Speichern auftreten. Für einen Kommentar muss die Verbindung diese Funktion in Craft unterstützen und schreiben dürfen.

## Ein Ordner oder eine neue Tabelle fehlt · Ab 2.7.0

- **Die Aktion fehlt im Menü.** Wähle Node-Version 2 mit Paket 2.7.0 oder neuer. Prüfe [Version und Updates](08-releases.md). Für [Ordner](02-connections.md) brauchst du **Craft Documents** mit **All Documents (Space)**.
- **Es ist nichts passiert.** Bei `preview` gleich `true` hast du nur eine Vorschau ausgeführt. Prüfe das Ziel und schalte erst dann **Write Changes** für genau eine Eingabe ein. Steht `unchanged` auf `true`, liegt der Ordner schon am Ziel.
- **Der Ordner lässt sich nicht löschen.** Prüfe, ob er noch Dokumente oder Unterordner enthält. Lass dir den Pfad erneut anzeigen und übernimm ihn einschließlich der Leerzeichen. Bei zwei gleichlautenden Pfaden benenne einen Ordner in Craft um.
- **Die Tabelle lässt sich nicht anlegen.** Öffne das Dokument oder die Tagesnotiz in Craft. Prüfe den Tag, vorhandene Tabellennamen und die Namen aller Spalten. Gib unter **Choices** jede Auswahl genau einmal in einer eigenen Zeile ein. [Tabellenformular prüfen](04-collections.md)
- **Die Liste ist unvollständig.** Meldet Craft weitere Ergebnisse, bricht die Node den Abgleich ab. Aktualisiere die Auswahl in n8n und starte die Vorschau erneut.
- **Das Speichern wurde nicht bestätigt.** Prüfe in Craft zuerst, ob der Ordner oder die Tabelle schon da ist. Schalte **Write Changes** aus und prüfe das Ziel erneut, bevor du den Schritt wiederholst.

## Die KI findet eine Aktion aus dem Editor nicht · Ab 2.6.1

1. Vergleiche die Version von `n8n-nodes-craft-apps3k` unter **Settings → Community nodes** mit der [Versionsübersicht](08-releases.md). Ab Paketversion 2.6.1 kannst du die KI bitten, die Aktionen für Node-Version 2 neu abzurufen. Ein vorhandener Schritt mit Version 1 bietet weiterhin die bisherigen Aktionen.
2. Für eine Projektvorschau brauchst du eine Craft-Verbindung für den gesamten Space. Bitte die KI um einen Entwurf, etwa „Plane in Craft Documents ein Projekt namens Küchengarten mit der Aufgabe Samen bestellen. Zeige nur die Vorschau.“
3. Prüfe im Entwurf **Connection Scope → All Documents (Space)** und **Document → Create Project**. Lass **Write Changes** ausgeschaltet. Mit **Execute step** erhältst du die Vorschau mit `taskCount` gleich `1`. In Craft wird dabei nichts angelegt.

Bei **Selected Documents** stehen unter **Document** nur **List** und **Find by Link** zur Verfügung. Die Auswahl im Node ändert die Freigabe in Craft nicht. [Verbindung und Projektvorschau prüfen](02-connections.md).

## Der Absatz fehlt oder wurde inzwischen geändert · Ab 2.6.0

Prüfe in **Block → Edit Paragraph** zuerst das Dokument oder das Datum. Der gewählte Tag muss schon eine Tagesnotiz haben. Lege in Craft zum Testen eine normale Textzeile außerhalb von Listen und Unterseiten an. Lade **Paragraph** neu und suche nach einem Wort der Zeile. Bei veraltetem Stand schalte **Write Changes** aus, wähle den Absatz erneut und prüfe den vollständigen Text unter `original`. Nach einer Unterbrechung prüfe in Craft, ob die neue Zeile bereits zu sehen ist.

## Der Schreibvorgang wurde unterbrochen · Ab 2.6.0

Schalte **Write Changes** aus. Prüfe zuerst in Craft, welche Schritte bereits angekommen sind. Warte bei **429** bis zum Ende der angezeigten Pause.

- **Create Project** legt zuerst das Dokument an, dann die Aufgaben und zum Schluss die Einleitung darüber. Suche nach dem Titel und ergänze nur das, was noch fehlt. Ein erneuter Lauf mit demselben Titel stoppt, sobald das Dokument gefunden wird.
- **Restore From Trash** verschiebt das Dokument an das ausgewählte Ziel. Prüfe dort und im Papierkorb, bevor du es erneut auswählst.
- **Sync Items** aktualisiert bestehende Zeilen vor dem Anlegen neuer Zeilen. Führe die Vorschau erneut aus. Stimmen die bereits gespeicherten Werte, erscheinen die Zeilen als `unchanged`. Bei einem Fehler in Zeile 2 zählt die Kopfzeile nicht mit. Prüfe den zweiten Datensatz und die genannte Spalte.

## Der Verbindungstest schlägt fehl

- Kopiere **API URL** und **API Key** erneut aus derselben Verbindung. Eine geteilte Dokumentadresse eignet sich nicht als API URL.
- Prüfe, ob du den Zugang für [Dokumente](https://apps3k-com.github.io/n8n-nodes-craft/setup/documents/?lang=de) oder [Tagesnotizen](https://apps3k-com.github.io/n8n-nodes-craft/setup/daily-notes/?lang=de) verwendest. In **API Key** gehört nur der Schlüssel.
- Bei **401** prüfe den Schlüssel. Bei **403** prüfe die Freigabe und bei Änderungen auch die Schreibrechte. Speichere den Zugang nach jeder Korrektur neu.

## Es wird nur die URL abgefragt

Prüfe unter **Settings → Community nodes**, ob `n8n-nodes-craft-apps3k` installiert ist. Ein weiteres Craft-Paket kann denselben Zugangstyp mit anderen Feldern registrieren. Lass vor dem Entfernen eines Pakets prüfen, welche Workflows es benötigen. Füge den Schlüssel niemals an die URL an.

## Die Liste ist leer oder zeigt den falschen Eintrag

- Prüfe in Craft, welche Dokumente du freigegeben hast. Wähle in n8n denselben **Connection Scope** und wähle das Dokument nach einem Wechsel erneut aus.
- Bei Aufgaben können **Inbox**, **Active** und **Logbook** unterschiedliche Ergebnisse liefern. Probiere bei Dokumentaufgaben im Space den Bereich **Document**.
- Bei gleichnamigen Dokumenten vergleiche die Kennungen. Prüfe in 2.4.1 anhand von **Document → List → Trash**, ob das gewünschte Ziel im Papierkorb liegt.
- Fehlen Tabellenspalten, öffne **Collection → Get Schema** und wähle die Tabelle erneut.

## Eine Änderung fehlt oder erscheint doppelt

Prüfe zuerst in Craft, ob der Eintrag schon da ist. Besonders nach einer Zeitüberschreitung kann der Schreibvorgang erfolgt sein. Verwende **Update** für vorhandene Inhalte. Prüfe bei Dateien den Feldnamen unter **Binary** und das Ziel.

## Eine Option fehlt

Sieh unter [Versionen und Updates](08-releases.md) nach. Wenn du Hilfe brauchst, nenne Paketversion, Node-Version, Operation und eine bereinigte Fehlermeldung. Entferne Schlüssel, Verbindungsadressen, Dokumentinhalte und personenbezogene Daten.
