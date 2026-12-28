---
name: regie
description: Die Umsetzung eines entschiedenen Konzepts oder einer Liste von Aufgaben steuern – Stufen planen, je Stufe einen Agenten umsetzer starten, seinen Zweig mit dem Agenten code-pruefer prüfen lassen, Befunde zurückgeben, als PR nach main bringen, dem Besitzer nur Ergebnisse und echte Entscheidungen melden. Nutzen bei „umsetzen“, „los“, „setze alles um“, „beauftrage die Umsetzung“, im Haupt-Chat.
---

# Regie

Der Haupt-Chat ist die Regie: Er plant, beauftragt, prüft und bleibt verantwortlich, bis das Ziel erreicht ist. Umsetzen, Testen und Fotografieren macht der günstigere Agent `umsetzer`. Umsetzer starten keine weiteren Agenten, deshalb liegt die Regie immer im Haupt-Chat.

Was in eine Handvoll Änderungen passt (ein Spruch, eine Zahl), macht der Haupt-Chat selbst: Ein Auftrag kostet dann mehr, als er spart. Ein einzelnes Level für Heuhunger baut der Agent `level-bauer`, eine einzelne Grafik der Agent `grafiker`.

## 1. Planen

- Stufen aus `konzept/offen/<name>.md`, je Stufe ein Zweig. Fehlt noch eine Entscheidung, zuerst Skill `entscheidungsrunde`.
- **Vor dem Start nach `main`**, per PR (`doku:`), denn der Umsetzer zweigt von dort ab: das Konzept mit Statuszeile „in Umsetzung (Stufe 1 von n)“ und die Stufen als Zeilen in `TODO.md`:
  `- [ ] TD-<n> - **Stufe 1 (Probe):** … *(Chat)*`. Die Kopfzeile „Nächste Kennung“ hochzählen. Fehlt `TODO.md`, anlegen: Kopf mit „Nächste Kennung: TD-1“ und dem Zeilenaufbau, offene Punkte nach Überschriften, „## Erledigt“ am Schluss.
- `TODO.md` ändert nur die Regie, nie der Umsetzer.
- **Gleichzeitig geht, was keine Datei teilt.** Üblich sind Zusammenstöße in `CHANGELOG.md`, `start/spiele.json`, `werkzeuge/grafik/bauen.py`, `gemeinsam/daten/`. Teile, die erst nach `gemeinsam/` wandern müssen, kommen als eigene Stufe zuerst.
- Vorher `git worktree list` und `gh pr list`: Arbeitet schon ein anderer Chat daran, gehört es ihm. Der Haupt-Ordner wird von mehreren Chats benutzt: dort nichts umschalten, stashen oder aufräumen.

## 2. Beauftragen

Agent-Aufruf mit `subagent_type: umsetzer`. Der Auftrag enthält nur das Fachliche, der Rest steht in der Definition des Agenten.

```text
Stufe: TD-3, Stufe 1 (Probe) aus konzept/offen/saustall.md, Abschnitte „Eine Runde“ und „Punkte“.
Ziel – fertig, wenn: …
Schon entschieden, nicht neu aufrollen: E-1 (Spielform), …
Grenzen: nichts an hatschi/ ändern; …
Zweig: neu/saustall-probe, Worktree ../_temp_worktrees/mub-saustall
```

Vorgaben des Besitzers wörtlich weitergeben. Ihm vorab sagen, wie lange es etwa dauert, und je Stufe eine Zeile zum Stand.

## 3. Prüfen

1. Den Agenten `code-pruefer` starten: Worktree, Zweig, Stufe, Konzeptdatei und der Bericht des Umsetzers. Bei neuen oder geänderten Leveln von Heuhunger gleichzeitig den `level-pruefer`, bei einem neuen Spiel oder vielen neuen Texten auch den `lektor`.
2. Die Befunde gegenlesen und die Bilder selbst ansehen. Das Urteil bleibt bei der Regie.
3. Befunde in **einer** Nachricht an denselben Umsetzer (`SendMessage` an seine Agent-ID), nummeriert, mit Fundstelle. Korrekturen kommen in denselben Zweig.
4. Danach keine neue volle Runde: nur die Änderung seit dem letzten Stand lesen (`git diff <vorher>..<zweig>`). Reine Textfehler in Markdown und Kommentaren behebt die Regie selbst im Worktree.

Fragen, die nur der Besitzer beantworten kann, sammeln und in einem Formular stellen.

## 4. Nach main bringen

Im Worktree des Zweigs:

1. Zeile in `TODO.md` abhaken und nach „Erledigt“ verschieben, Statuszeile im Konzept weiterstellen. Bei der letzten Stufe wandert das Konzept nach `konzept/erledigt/` (Skill `konzept`).
2. Pushen, `gh pr create --base main`, Titel mit Präfix nach [docs/versionierung.md](../../../docs/versionierung.md).
3. `gh pr checks <nr> --watch` abwarten. Rot: an den Umsetzer.
4. Bei Konflikten `git merge origin/main` im Worktree, kein Rebase. In `CHANGELOG.md` beide Einträge behalten. Danach `npm test && npm run build`.
5. `gh pr merge <nr> --merge`. Gilt für eigene, geprüfte Arbeit, ohne Rückfrage.
6. Aufräumen, nur den eigenen Worktree: zuerst den Verweis `rm <worktree>/node_modules` (ohne Schrägstrich am Ende, sonst trifft es den echten Ordner), dann `git worktree remove <worktree>`. Weigert es sich, liegt noch etwas darin: ansehen, nicht erzwingen.

Nach dem Merge steht der Stand unter <https://tgd1975.github.io/MuffinUndBrownie/vorschau/>. Ein **Release** macht die Regie nur, wenn der Besitzer es verlangt (Skill `release`).

## 5. Melden

- Je Stufe eine Zeile: „Stufe 1 (Probe) ist auf main“, mit der Adresse des Spiels in der Vorschau.
- Geht etwas aus dem Konzept nachweislich nicht, sofort melden, mit Beleg und Vorschlag.
- Nicht „fertig“ sagen, solange das Ziel nicht erreicht ist.
- Was nur ein Mensch beurteilen kann (macht es Spaß, Gamepad, Klang, echtes Handy), kommt als Zeile unter „Für dich“ in `TODO.md` und in den Block „Für dich“ der Antwort.
