# 03 · Aufgaben

Für eine erste Aufgabenliste genügt **Craft Daily Notes**. Für Aufgaben in einem bestimmten Dokument brauchst du **Craft Documents → All Documents (Space)** und Node-Version 2.

## Aufgaben finden

1. Wähle **Task → Get**.
2. Unter **Scope** bestimmst du, welche Aufgaben du sehen möchtest. Beginne mit **Inbox** für den Posteingang. **Active** zeigt aktive Aufgaben, **Upcoming** kommende Aufgaben und **Logbook** erledigte oder abgebrochene Aufgaben.
3. Im ganzen Space kannst du auch **Document** wählen und ein Dokument angeben. Klicke auf **Execute step** und prüfe die Liste.

> **In Vorbereitung** · Mit **All** im Space findest du auch Aufgaben ohne Datum in Dokumenten. Diese Auswahl steht auch für **Update** und **Delete** zur Verfügung. Die Vorauswahl bleibt **Active**.

## Eine Aufgabe im Space ändern

1. Lege in einem Testdokument über **Task → Add** die Aufgabe „Angebot prüfen“ an. Wähle unter **Location** den Eintrag **Document** und dann dein Testdokument. Alternativ sind **Inbox** und **Daily Note** möglich.
2. Merke dir die zurückgegebene Kennung. Bei mehreren Eingaben erstellt der Node je Eingabe eine Aufgabe.
3. Wähle **Task → Update**. Suche unter **Task Scope → Document** in deinem Testdokument oder übergib die Kennung direkt. Setze **State** auf **Done**.
4. Lies die Aufgabe im **Logbook** oder im Testdokument erneut. Mit **Delete** entfernst du eine Aufgabe. Prüfe vorher die Kennung.

Du kannst auch den Text, **Schedule Date** (geplanter Tag), **Deadline Date** (Fälligkeit) oder den Ablageort ändern. Leere optionale Felder behalten den bisherigen Wert.

## Aufgaben in Daily Notes

Unter **Task → Update → Tasks to Update** gibst du die Kennung aus **Get** an. Unter **Task → Delete** akzeptiert **Task IDs** eine Kennung, mehrere durch Kommas getrennte Kennungen oder eine Liste wie `["task-1", "task-2"]`.

> **In Vorbereitung** · Die Auswahl **Canceled** übermittelt auch bei älteren Workflows die richtige Schreibweise an Craft. Prüfe das Ergebnis im **Logbook**.
