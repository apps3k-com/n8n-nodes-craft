# 06 · Fehlerbehebung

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
