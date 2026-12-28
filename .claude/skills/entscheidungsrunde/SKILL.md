---
name: entscheidungsrunde
description: Review oder offene Fragen zu einem Konzept als nummerierte Befunde vorlegen – im Haupt-Chat als Formular –, die Antworten des Besitzers („ad 1 ack, ad 2 …“) auswerten und als Entscheidungen E-n in die Konzeptdatei übernehmen. Nutzen bei „review“, „was ist offen“, „was fehlt“, vor größeren Änderungen mit mehreren Ermessensfragen und immer dann, wenn der Besitzer mit „ad 1 … ad 2 …“ antwortet.
argument-hint: "<Konzept, z. B. saustall>"
---

# Entscheidungsrunde

Claude legt eine nummerierte Liste vor, der Besitzer antwortet knapp je Nummer, Claude trägt ein und setzt erst nach „umsetzen“ um. Konzept: $ARGUMENTS

## 1. Vorlegen

- Gründlich ansehen, bevor gefragt wird. Die Liste des Agenten `konzept-pruefer` ist die Vorlage dieser Runde.
- **Nummerierte Liste**, nach Gewicht, höchstens etwa 10 Punkte, lieber zwei Runden. Je Punkt:
  - **Befund** in einem Satz, mit Fundstelle (Abschnitt „Punkte“, E-2, Datei)
  - **Folge**, wenn man nichts tut
  - **Vorschlag**, Empfehlung zuerst, bei echten Alternativen a/b mit je einem Halbsatz Abwägung
- **Im Haupt-Chat als Formular** (`AskUserQuestion`): je Punkt eine Frage, die empfohlene Antwort als erste Option, dazu „Du entscheidest“. Höchstens 4 Fragen je Formular. Die nächste Runde erst, wenn die vorige beantwortet ist, denn Antworten ändern Folgefragen. Jede Frage muss für sich verständlich sein. Bei Aussehen und Aufteilung hilft eine Skizze als Vorschau.
- Agenten stellen kein Formular: Der `umsetzer` gibt Fragen im Bericht an die Regie, die sie stellt.
- **Der Besitzer entscheidet**, was Spielende sehen, lesen, hören oder bedienen, wie schwer es ist, und alles, was Spielstände oder Rekorde entwertet.
- **Claude entscheidet** Technik ohne solche Folgen: Aufteilung in Dateien, Namen im Code, Art des Tests, Reihenfolge der Commits. Nicht fragen, sondern als „entschieden: …“ ans Ende der Liste stellen, damit Widerspruch möglich ist.

## 2. Antworten auswerten

| Antwort | Bedeutung |
|---|---|
| `ack`, `ja`, `ok`, `do it` | Vorschlag eintragen |
| `mir egal`, `du entscheidest`, `such dir was aus` | Claude entscheidet, begründet kurz und trägt ein |
| `keine ahnung worum es geht` | ohne Fachwörter neu erklären, nicht eintragen |
| Gegenfrage („wollten wir nicht …?“) | erst beantworten, dann neu vorschlagen, nicht stillschweigend eintragen |
| `… ist muss` | harte Anforderung: weitersuchen statt ausweichen |
| nichts zu einem Punkt | offen lassen und in der Rückmeldung erwähnen |

## 3. Dokumentieren

- Jede Entscheidung bekommt eine Nummer E-n im Abschnitt „Entscheidungen“ von `konzept/offen/<name>.md`, mit Kurzwort: `E-3 (Korbgröße)`. Die höchste vergebene: `grep -o "E-[0-9]*" konzept/offen/<name>.md | sort -t- -k2 -n -u | tail -1`.
- Inhalt: die Entscheidung **fett**, der Grund in den Worten des Besitzers, verworfene Alternativen in einem Halbsatz („statt …“), das Datum über der Tabelle. Geänderte behalten ihre Nummer (Skill `konzept`).
- Den übrigen Text angleichen, damit nichts Altes stehen bleibt, das widerspricht. Statuszeile nachführen.
- In der Konzeptphase ändert sich **nur die Konzeptdatei**.

## 4. Zurückmelden

Je Nummer eine Zeile: eingetragen (E-n) / entschieden von Claude: … / offen, weil … Umgesetzt wird erst nach „umsetzen“ oder „los“, dann über den Skill `regie`.
