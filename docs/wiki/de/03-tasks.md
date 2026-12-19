# 03 · Aufgaben

Für eine erste Aufgabenliste genügt **Craft Daily Notes**. Für Aufgaben in einem bestimmten Dokument brauchst du **Craft Documents → All Documents (Space)** und Node-Version 2.

> **Noch nicht veröffentlicht** · Für ein neues Projekt kannst du mit [Document → Create Project](02-connections.md) bis zu 20 Aufgaben auf einmal planen. Lass **Write Changes** aus, um zuerst die Aufgaben und Termine zu prüfen.

## Aufgaben finden

1. Wähle **Task → Get**.
2. Unter **Scope** bestimmst du, welche Aufgaben du sehen möchtest. Beginne mit **Inbox** für den Posteingang. **Active** zeigt aktive Aufgaben, **Upcoming** kommende Aufgaben und **Logbook** erledigte oder abgebrochene Aufgaben.
3. Im ganzen Space kannst du auch **Document** wählen und ein Dokument angeben. Klicke auf **Execute step** und prüfe die Liste.

> **Ab 2.4.2** · Mit **All** im Space findest du auch Aufgaben ohne Datum in Dokumenten. Diese Auswahl steht auch für **Update** und **Delete** zur Verfügung. Die Vorauswahl bleibt **Active**.

## Eine Aufgabe im Space ändern

1. Lege in einem Testdokument über **Task → Add** die Aufgabe „Angebot prüfen“ an. Wähle unter **Location** den Eintrag **Document** und dann dein Testdokument. Alternativ sind **Inbox** und **Daily Note** möglich.
2. Merke dir die zurückgegebene Kennung. Bei mehreren Eingaben erstellt der Node je Eingabe eine Aufgabe.
3. Wähle **Task → Update**. Suche unter **Task Scope → Document** in deinem Testdokument oder übergib die Kennung direkt. Setze **State** auf **Done**.
4. Lies die Aufgabe im **Logbook** oder im Testdokument erneut. Mit **Delete** entfernst du eine Aufgabe. Prüfe vorher die Kennung.

Du kannst auch den Text, **Schedule Date** (geplanter Tag), **Deadline Date** (Fälligkeit) oder den Ablageort ändern. Leere optionale Felder behalten den bisherigen Wert.

## Aufgaben in Daily Notes

Unter **Task → Update → Tasks to Update** gibst du die Kennung aus **Get** an. Unter **Task → Delete** akzeptiert **Task IDs** eine Kennung, mehrere durch Kommas getrennte Kennungen oder eine Liste wie `["task-1", "task-2"]`.

> **Ab 2.4.2** · Die Auswahl **Canceled** übermittelt auch bei älteren Workflows die richtige Schreibweise an Craft. Prüfe das Ergebnis im **Logbook**.

## Eine Aufgabe wiederholen

> **Ab 2.5.0 · Node-Version 2** · Für **Craft Documents → All Documents (Space)** und **Craft Daily Notes**.

1. Wähle **Task → Add**. In Daily Notes öffnest du unter **Tasks to Add** für jede Aufgabe eine eigene Zeile.
2. Gib „Pflanzen gießen“ ein und setze **Schedule Date** auf `tomorrow`.
3. Wähle unter **Repeat** den Eintrag **After Completion**, unter **Frequency** den Eintrag **Weekly** und unter **Repeat Every** die Zahl `2`. Sobald du die Aufgabe erledigst, plant Craft den nächsten Termin zwei Wochen nach dem tatsächlichen Abschluss.
4. Soll die Aufgabe auch bei verspäteter Erledigung im ursprünglichen Rhythmus bleiben, wähle **Fixed Schedule**. Unter **Weekdays** kannst du etwa Freitag auswählen. Für Monatsenden wähle **Monthly → Days of the Month → Last Day**.
5. Eine Erinnerung ist bei einer neuen Regel ausgeschaltet. Aktiviere **Repeat Reminder** und trage unter **Reminder Time** etwa `09:00` ein, wenn du am geplanten Tag erinnert werden möchtest.

Mit **Task → Get** kannst du das Ergebnis prüfen. Bei **Update** behält **Don't Change** die Serie bei. Eine neue Regel ersetzt die bisherigen Wiederholungseinstellungen einschließlich der Erinnerung. **Stop Repeating** beendet die Serie und lässt die Aufgabe bestehen.

## Einen Termin entfernen

> **Ab 2.5.0 · Node-Version 2**

Wähle bei **Task → Update** unter **Clear Dates** den Eintrag **Schedule Date** für den geplanten Tag oder **Deadline Date** für die Frist. Lass das ausgewählte Datumsfeld leer. Zum Ändern eines Datums trägst du dort stattdessen `YYYY-MM-DD`, `today`, `tomorrow` oder `yesterday` ein und entfernst die Auswahl unter **Clear Dates**. Ein leeres Feld allein behält den bisherigen Termin.
