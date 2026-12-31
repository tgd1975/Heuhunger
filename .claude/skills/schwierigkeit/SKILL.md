---
name: schwierigkeit
description: Die Schwierigkeit eines Spiels, Levels oder Rätsels planen, prüfen und nachstellen, damit es schaffbar bleibt – Spuren und Hinweisleiter, Verlauf, Nachsicht, Kosten eines Fehlers, Tests mit geübter, ungeübter und fahriger Hand, Kaltprobe. Nutzen bei „zu schwer“, „zu leicht“, „da bleibt man hängen“, „ist das schaffbar?“, „woher soll man das wissen?“, bei einem neuen Spiel, Rätsel oder Level, und **bevor ein Hinweis, Spruch oder Dialog gestrichen oder umgeschrieben wird**, denn er kann die einzige Spur zur Lösung sein.
---

# Schwierigkeit

**Schwer darf es sein, unklar nie.** Wer scheitert, soll wissen, woran es gelegen ist und was er als Nächstes versucht. Gespielt wird freiwillig, von Kindern etwa zwischen 10 und 14: Wer nicht weiterweiß, liest keine Lösung nach, sondern macht zu.

Es gibt zwei Arten von schwer. Zuerst klären, welche gemeint ist:

| | Rätsel | Geschick |
|---|---|---|
| Man scheitert, weil | man nicht draufkommt | man zu langsam oder ungenau ist |
| Leichter wird es durch | mehr und bessere Spuren (1, 2) | Zeit, Platz, Nachsicht (3) |
| Falsch wäre | mehr Zeit geben | noch ein Hinweis |
| Prüfen mit | Kaltprobe, Rätseltabelle | Testspieler mit verschiedenem Können |

**Wie schwer** ein Spiel sein soll, entscheidet der Besitzer, am besten nach dem Probespielen. Vorbild ist Saustall!, E-5: „Es ist schwer und bleibt es. Die Spiele der Reihe sind verschieden, da darf ein schwereres dabei sein.“ Die Zahlen dahinter sind Technik.

## 1. Spuren: Woher weiß man das?

Für jedes Rätsel eine Zeile, im Konzept oder beim Level. **Ein leeres Feld ist ein Fehler.**

| Rätsel | Was man wissen muss | Wo man es gelernt hat | Spuren am Ort | Wer hängt, bekommt |
|---|---|---|---|---|
| Lade finden | Der Klangstab klingt | Vorspiel: drei Stäbe angestupst | Ein Blatt streift eine Lade, sie klingt | „DA HAT WAS GEKLUNGEN.“ |

- **Zwei Spuren von verschiedener Art**, eine davon ohne Text: Bild, Klang, Bewegung, oder jemand macht es vor. Texte werden weggedrückt und überlesen.
- **Eine Spur am Ort selbst.** Was drei Räume vorher gesagt worden ist, hat man vergessen. Ausnahme: Es kommt immer wieder, wie ein Lieblingswort der Figur.
- **Auch die Wirkung muss man kennen,** nicht nur das Werkzeug. Wer HELL nur von einer Kerze kennt, weiß nicht, dass Spatzen davon lachen. Also vorher einmal harmlos zeigen.
- **Der erste Schritt zählt mit.** Oft ist klar, was etwas bewirkt, aber nicht, dass man hier klopfen, warten oder sich selbst meinen kann.
- **Auch das Falsche antwortet.** Jeder naheliegende Fehlversuch bekommt eine eigene Antwort, die ihn ausschließt oder näher hinführt: „DER FOLGT NICHT. DER GIBT DEN TON AN.“ Passiert gar nichts, glaubt man, falsch gedrückt zu haben.
- Eine falsche Fährte braucht eine Antwort, die sie beendet. Auch ein lustiger Spruch kann eine legen: Wer „SPÄTESTENS BEIM ZWEITEN PFIFF“ liest, pfeift überall zweimal dasselbe.

### Holzhammer oder Hinweis?

Eine Erzählung darf andeuten, ein Spiel muss sicher sein, dass es ankommt. Beides geht, wenn der Hinweis zur richtigen Zeit und auf dem richtigen Weg kommt.

- **Holzhammer:** sagt die Lösung, bevor man es versucht hat, erklärt eine Pointe oder wiederholt, was man gerade gesehen hat. Weg damit.
- **Hinweis:** ohne ihn weiß man etwas nicht, das man zum Weiterspielen braucht. Er bleibt, und wenn er stört, bekommt er einen anderen Träger.

**Vor dem Streichen fragen:** Was weiß man danach nicht mehr? Steht das noch an einer zweiten Stelle? Wenn nicht: in ein Bild, einen Klang oder die Rede einer Figur verlegen, oder auf eine spätere Stufe der Leiter. Umgekehrt ist ein Spruch, der nur Spaß macht, kein Hinweis und braucht auch nicht zu helfen.

## 2. Hinweisleiter

Hilfe kommt in Stufen, jede ein bisserl deutlicher:

| Stufe | Wann | Was |
|---|---|---|
| 0 | immer | Die Welt zeigt es: Bild, Klang, Bewegung |
| 1 | beim Hinkommen | Eine Figur sagt etwas in ihrer Art, der Hinweis steckt nebenbei drin |
| 2 | 2 Fehlversuche oder 45 Sekunden ohne Fortschritt | **Wohin** man schauen soll |
| 3 | 2 weitere oder 45 Sekunden | **Womit** es geht |
| 4 | 2 weitere, oder man fragt danach | Was zu tun ist, klipp und klar |

Die Zeiten sind Startwerte für Rätsel, noch nicht erprobt. Wo es auf Tempo ankommt, gehören kürzere hin (Zehn Pfoten: 2 Fehler oder 4 Sekunden bei Wörtern).

- **Ohne Fortschritt** heißt: nichts Neues gesehen, gehört oder bewirkt. Wer herumschaut und lacht, hängt nicht.
- Fehlversuche zählen je Rätsel. Ist es gelöst, verschwindet der Hinweis sofort und kommt nicht wieder.
- Hinweise kosten nichts, weder Punkte noch Spott.
- Stufe 4 muss es geben. Niemand darf für immer feststecken.
- Lesedauer nach `gemeinsam/daten/lesezeit.json`, Texte nach Skill `oesterreichisch`, in den `daten/`-Ordner.

Schon da: `bis` und `mal` in `hatschi/daten/hinweise.json` (der Hinweis endet, wenn man es getan hat), `hilfe` je Abschnitt in den Leveln von Heuhunger, `finden.hinweisMs` in Zehn Pfoten (wer eine Taste schon besser kann, wartet länger auf Hilfe).

## 3. Geschick: leichter und schwerer

Reihenfolge beim Nachstellen, das Unauffällige zuerst:

1. **Nachsicht:** Was knapp daneben ist, zählt. Hatschi!: nach der Kante noch 6 Bilder lang springen, ein zu früher Druck gilt 7 Bilder lang.
2. **Vorwarnung** länger und deutlicher.
3. **Weniger auf einmal**, mehr Platz.
4. **Langsamer.** Das merkt man am stärksten, deshalb zuletzt.

Mitlernen statt Stufen wählen, wo es Runden gibt. Ein Fehler wirkt stärker als ein Treffer, und es gibt eine Untergrenze:

| Spiel | Treffer | Fehler | Grenzen |
|---|---|---|---|
| Kuckuck im Heu (`regeln.json`, `tempo`) | Tempo x 1,035, flott x 1,06 | verpasst x 0,88, daneben x 0,92 | 0,6 bis 2,1 |
| Stibitzt! (`regeln.json`, `schwierigkeit`) | + 0,045 | − 0,05 bis − 0,09 | 0 bis 1, die nächste Runde beginnt bei 60 % davon |

Level mit fester Karte und Rekorden lernen nicht mit: Hatschi!, Saustall!, Heuhunger. Ändert sich dort die Schwierigkeit, stimmen alte Rekorde nicht mehr. Dann [docs/versionierung.md](../../../docs/versionierung.md) lesen und den Besitzer fragen.

## 4. Verlauf

- Neues zuerst gefahrlos zeigen, dann verlangen, dann mit Bekanntem verbinden. Immer nur eine neue Sache auf einmal.
- Der erste Erfolg kommt gleich am Anfang und ohne Text.
- Nach einer schweren Stelle kommt eine leichte. Der Schluss prüft, was man kann, und nichts Neues.
- Bei zwei Figuren oder Wegen: jeden für sich durchgehen. Was man nur am anderen Weg lernt, hat hier niemand gelernt.

## 5. Was ein Fehler kostet

- Je schwerer die Stelle, desto näher der Neubeginn. Nicht noch einmal machen müssen, was man schon gekonnt hat.
- Keine Sackgassen: Es geht immer weiter, ohne Neustart.
- Gleich noch einmal versuchen können, ohne Umweg über ein Menü.

## 6. Prüfen

**Im Test** (`<spiel>/tests/`), über dieselben Eingaben wie ein Mensch:

| Wer spielt | Muss herauskommen | Vorbild |
|---|---|---|
| geübt | kommt weit, und es wird knifflig | `stibitzt/tests/spielen.test.ts` |
| ungeübt, langsam und zittrig | hat Erfolg, schafft das Level | `ANFAENGER` in `stibitzt/tests/Testhand.ts`, `GEMUETLICH` in `saustall/tests/level.test.ts` |
| fahrig, drückt wild | gewinnt nicht, steckt aber nie fest | `FAHRIG` ebendort |
| gar niemand | verliert oder wartet, wird nicht gehetzt | `kuckuck-im-heu/tests/runde.test.ts` |

- Kein Meister als Maßstab: Bei Hatschi! müssen dem Testspieler vier von sechs Versuchen gelingen.
- Rätsel: Ein Test geht alle durch und verlangt, dass jede Lösung nur braucht, was man bis dahin gelernt hat, und dass alle Stufen der Leiter einen Text haben.

**Kaltprobe** für Rätsel: Einen frischen Agenten (`general-purpose`) starten, der weder Konzept noch Code kennt und nichts lesen darf. Er bekommt der Reihe nach nur, was man im Spiel sieht und hört, und sagt, was er als Nächstes versucht und warum. Kommt er nicht drauf, fehlt eine Spur. Kommt er drauf, beweist das wenig: Er ist geduldiger als jedes Kind. Seine falschen Vermutungen sind die Fehlversuche, die eine Antwort brauchen. Nach einer Änderung einen neuen Agenten nehmen, der alte kennt die Stelle schon.

**Mit Menschen:** Was nur beim Spielen auffällt (macht es Spaß, wo wird es zäh), kommt als eine Zeile unter „Für dich“. Beim Zuschauen nichts sagen: Jede Stelle, an der man gern helfen würde, braucht eine Spur.

## 7. Ergebnis

- Bei einem Konzept: die Rätseltabelle, dazu eine Zeile, wie schwer es sein soll, und die Startwerte.
- Beim Prüfen: nummerierte Befunde, das Schwerste zuerst. Je Befund die Stelle, was man dort nicht wissen oder nicht können kann, und der kleinste Eingriff.
- Nie nur „leichter gemacht“ melden, sondern was sich geändert hat und welcher Testspieler es jetzt schafft.
