---
name: konzept
description: Ein Konzept für ein neues Spiel oder eine größere Änderung anlegen, führen und abschließen – Datei unter `konzept/offen/`, Gerüst mit Ziel, Entscheidungen E-n und Stufen der Umsetzung, Konzeptphase bis „umsetzen“, danach `erledigt/` oder `verworfen/`. Nutzen bei „wir machen ein Konzept“, „Konzept dazu“, „schreib das auf, bevor wir es bauen“, „das Konzept ist fertig umgesetzt“, „das verwerfen wir“, „wo liegt das Konzept“, und immer, wenn ein Konzept die Ablage wechselt.
argument-hint: "<Kurzname> [anlegen|führen|abschließen|verwerfen]"
---

# Konzepte

Ein Konzept ist die Diskussionsgrundlage für etwas, das größer ist als eine Kleinigkeit: ein neues Spiel, eine neue Spielart, eine Welt, mehrere Ermessensfragen zu Aussehen, Wortlaut oder Bedienung. Ein einzelnes Level braucht keines, dafür gibt es den Skill `neues-level`. Auftrag: $ARGUMENTS

| Ordner | Phase | Was darin liegt |
|---|---|---|
| `konzept/offen/` | Diskussion bis zur laufenden Umsetzung | Worüber noch gesprochen wird und was gerade gebaut wird |
| `konzept/erledigt/` | umgesetzt | Das Konzept samt „Umgesetzt am …“ und den Abweichungen, als Begründung dessen, was das Spiel tut |
| `konzept/verworfen/` | verworfen | Was der Besitzer nicht will, mit seinem Grund, damit es nicht noch einmal aufgerollt wird |

`docs/` bleibt für das, was dauerhaft gilt (Ablauf, Versionen, Zeichenlegende).

## 1. Anlegen

Datei `konzept/offen/<kurzname>.md`, klein, mit Bindestrichen. Mehrere Chats teilen sich den Haupt-Ordner, deshalb in einem eigenen Worktree: `git worktree add ../_temp_worktrees/mub-<kurzname> -b doku/konzept-<kurzname> origin/main`.

```markdown
# Konzept: <Titel>

Stand: <JJJJ-MM-TT> · Status: **in Diskussion** · betrifft <Ordner, die es berührt>

## Ziel

Was die Spielenden danach können oder sehen, in wenigen Sätzen. Nicht Ziel: was ausdrücklich draußen bleibt.

## … (je nach Thema: eine Runde, Steuerung, Punkte, Spielarten, Level, was schon da ist und was fehlt)

## Stufen der Umsetzung

| Stufe | Inhalt | Fertig, wenn |
|---|---|---|
| Stufe 1 (Probe) | … | … |

## Entscheidungen

Entschieden am <Datum>. Offen ist <nichts mehr | was>.

| Nr. | Frage | Entscheidung |
|---|---|---|
| E-1 (Kurzname) | Die Frage, wie sie gestellt wurde | **Die Antwort**, mit Grund in den Worten des Besitzers |
```

- **Statuszeile** immer in dieser Form. Phasen: `in Diskussion`, `entschieden, noch nicht umgesetzt`, `in Umsetzung (Stufe 2 von 4)`, `umgesetzt`, `verworfen`. Das Datum ist das der letzten inhaltlichen Änderung.
- **Entscheidungen** heißen E-1, E-2 … je Konzept, fortlaufend, nie wiederverwendet. Eine geänderte behält ihre Nummer und trägt kursiv dazu: *(Geändert am <Datum>, vorher: …; Grund)*.
- **Stufen**: jede für sich spielbar und einzeln nach `main` zu bringen. „Fertig, wenn“ muss man prüfen können: Lösungstest, Blick auf den Bildschirm, Probespiel. Bei einem neuen Spiel ist Stufe 1 eine Probe mit wenigen Leveln, bevor viel gezeichnet wird.
- **Was hineingehört:** was das Spiel tut und warum, Wortlaut der Sprüche, Zahlen als Startwerte, eine Skizze des Bilds, Geräte (Tastatur, Gamepad, Berührung), Folgen für Spielstände und Rekorde. **Was nicht:** fertiger Code, Testbefehle, Versionsnummern.
- **Schaffbar:** wie schwer es sein soll, bei Rätseln die Tabelle mit den Spuren (Skill `schwierigkeit`).
- Bei einem neuen Spiel auch: Kachel samt Szene in der Auswahl, Hilfe, ob das Impressum etwas braucht (Tabelle in `CLAUDE.md`).

Ein älteres Konzept mit anderem Aufbau wird nicht umgebaut, nur Ordner und Statuszeile kommen in diese Form.

## 2. Konzeptphase

Solange der Besitzer nicht „umsetzen“ oder „los“ sagt, wird **nur die Konzeptdatei** geändert: kein Code, keine Grafik, keine Zeile in `TODO.md`. Das steht in der ersten Statuszeile des Chats („Konzeptphase: ändere nur `konzept/offen/<name>.md`“).

1. Entwurf schreiben, dann den Agenten `konzept-pruefer` darüber lesen lassen.
2. Offene Fragen und seine Befunde gehen über den Skill `entscheidungsrunde` an den Besitzer, die Antworten werden E-n.
3. Ist alles entschieden, wird die Statuszeile „entschieden, noch nicht umgesetzt“. Die Datei bleibt in `offen/` und kommt per PR (`doku:`) nach `main`.
4. Stufen kommen **erst in `TODO.md`**, wenn die Umsetzung beginnt. Mit „umsetzen“ übernimmt der Skill `regie`.

## 3. Ablage wechseln

Immer mit `git mv`, in einem Commit mit Statuszeile und nachgezogenen Verweisen.

| Von → nach | Wann | Statuszeile |
|---|---|---|
| `offen/` → `erledigt/` | Mit der letzten Stufe, als letzter Commit in deren Zweig | `Status: **umgesetzt**`, dazu „Umgesetzt am <Datum>“ mit den Abweichungen von der Planung |
| `offen/` → `verworfen/` | **Nur auf das Wort des Besitzers.** Nie, weil es lange liegt | `Status: **verworfen am <Datum>**`, darunter der Grund in seinen Worten |
| zurück nach `offen/` | Der Besitzer will es wieder aufnehmen | `in Diskussion` oder `in Umsetzung`, der alte Vermerk bleibt stehen |

Verweise auf den alten Pfad suchen: `git grep -n "<kurzname>\.md"`. Relative Links in der Datei selbst prüfen.

## 4. Was ein Konzept nicht ist

- Kein Auftrag an den Umsetzer: Der Auftrag nennt die Stufe und verweist aufs Konzept.
- Kein Gesprächsprotokoll: Was entschieden ist, steht als E-n, nicht der Weg dorthin.
- Keine Aufgabenliste: Laufende Stufen und Aufgaben des Besitzers stehen in `TODO.md`.
