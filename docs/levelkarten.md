# Levelkarten

Jedes Level ist eine Datei `heuhunger/daten/level/<id>.json`, Form `Leveldaten` in `heuhunger/src/welt/typen.ts`. Die Karte ist eine Liste gleich langer Zeilen, ein Zeichen ist eine Kachel (16 x 16 Pixel). Üblich sind 11 Zeilen, davon unten zwei Zeilen `#`.

Was hier steht, lesen `heuhunger/src/welt/Karte.ts` (Gelände) und `heuhunger/src/welt/Welt.ts` (`richteEin`, Dinge) sowie `heuhunger/daten/futter.json` und `heuhunger/daten/pflanzen.json`. Ändert sich dort etwas, diese Seite mitziehen.

Level, die es nur zu zweit gibt, liegen in `heuhunger/daten/level-zuzweit/` und heißen `z1-1` und so weiter. Welches Level der Geschichte sie ersetzen, steht unter `statt` in `heuhunger/daten/zuzweit.json`. Sie haben 12 Zeilen: Brownie steht in Zeile 5, Muffin in Zeile 10. Der Boden dazwischen darf nur dort aus `=` sein, wo Muffin nichts zum Hinaufsteigen hat, sonst kommt er auf den falschen Weg.

## Gelände

| Zeichen | Bedeutung |
|---|---|
| `.` | leer |
| `#` | fest |
| `n` | nur obere Hälfte fest: darunter ein Spalt, durch den nur Muffin kriecht |
| `=` | Brett: von unten durchlässig, von oben fest |
| `f` | hohler Boden: dünner und rissig gezeichnet, bricht beim Betreten, kommt nach 3,5 Sekunden wieder, aber nicht über einer Figur |
| `w` | Wasser: wer nass wird, landet beim letzten Häuschen |

Links, rechts und unten ist die Welt zu, auch ohne `#`. Oben ist sie offen, außer die erste Zeile ist dort `#`.

## Figuren und Orte

| Zeichen | Bedeutung |
|---|---|
| `M` `B` | Muffin, Brownie (müssen zu `figuren` passen, die erste dort ist anfangs aktiv) |
| `H` | Häuschen: Deckung und Rückkehrpunkt. Linke Spalte, 3 Kacheln breit |
| `Z` | Ziel: erreicht, wenn alle Figuren zugleich dort sind. Bei mehreren `Z` genügt es, dass jede Figur bei einem davon ist |

## Fundstücke und Pflanzen

| Zeichen | Bedeutung |
|---|---|
| `o` | Salat |
| `L` | Leckerli: genau 3 je Level der Geschichte. Gibt 5 Sekunden Popcorn-Sprung |
| `O` | großes Salatblatt: Muffin trägt es als Deckung, beim Springen fällt es ab |
| `d` | Duftmarke, nur beim Schnuppern zu sehen |
| `*` `l` `k` `X` | Gänseblümchen, Löwenzahn, Klee, Lorbeer (giftig) |

## Futter

Hängt, wenn direkt darüber `#`, `=` oder `n` ist und direkt darunter nichts Festes. Hängendes holt nur Brownie herunter.

| Zeichen | Futter | Wofür |
|---|---|---|
| `K` | Kohlrabi | Gewicht 2, angebissen 1; Trittstufe |
| `G` | Gurke | rollt bis zum Hindernis, löst `t` aus |
| `C` | Karotte | fällt sie an einem Loch `x` vorbei, steckt sie dort als Stufe |
| `T` | Zucchini | lang und flach, Brücke |
| `P` | Paprika | angebissen ein Boot |
| `S` | Süßkartoffel | Gewicht 4, angebissen 2; ganz nur zu zweit zu schieben |
| `F` | Fenchel | überdeckt Gerüche im Umkreis von 9 Kacheln |
| `U` | altes Heu | Köder für den Saugroboter |
| `u` | Heupfropf | verstopft einen Gang, drei Bisse |

Futter mit `"nachschub": true` ist nie endgültig weg: Wird es ganz aufgefressen oder fällt es ins Wasser, liegt es nach 1,5 Sekunden wieder heil am alten Platz. Hing es dort, liegt es dann am Boden darunter, damit auch eine Figur allein herankommt. Paprika schwimmt.

## Schalter, Gatter, Gefahren

| Zeichen | Bedeutung |
|---|---|
| `1` – `4` | Gatter. Gleiche Ziffer untereinander ergibt ein Gatter |
| `5` – `9` | Steg, erscheint beim Schalten |
| `a` `b` `c` | Platte: an, solange genug Gewicht darauf ist (eine Figur wiegt 1) |
| `r` `s` | Riegel: bleibt an, sobald eine Figur ihn berührt |
| `h` `i` | Hebel: Brownie zieht ihn im Männchen, bleibt an |
| `t` | Glocke: bleibt an, sobald eine Gurke anrollt |
| `D` | Ladestation: bleibt an und schaltet alle Saugroboter ab |
| `x` | Loch in der Wand für die Karotte |
| `R` | Saugroboter |

## Weitere Felder

- `verbindungen`: Schalterzeichen zu Ziffern, zum Beispiel `{"a": ["1"]}`. Hat eine Ziffer mehrere Schalter, müssen alle an sein.
- `spalt`: Gatter, unter denen Muffin durchkriecht. Futter kommt auch durch ein offenes Gatter nur, wenn es durch diesen Spalt passt.
- `schwer`: Gewicht, das eine Platte braucht, sonst 1.
- `mut`: so viele Kacheln geht Muffin ohne Deckung. In Gartenleveln gilt es nicht.
- `treffen`: `true`, wenn die beiden getrennt beginnen und nur die erste Figur steuerbar ist.
- `gefahr`: Riesenfüße (`fuesse`) oder Raubvogel (`vogel`) zwischen zwei Spalten, mit Dauer von Ruhe, Warnung und Gefahr in Sekunden.
- `erstSchauen`: Spalte, die Muffin erst überschreitet, wenn er in diesem Level einmal geschaut hat. Nur für das Einführungslevel, davor muss ein Dach sein.
- `blickNoetig`: Spalten, über die Brownie nur geht, solange Muffins Markierungen leuchten. Er braucht davor ein Dach, zu dem er immer zurückkann.
- `rastet`: Gatter, die schon offen bleiben, sobald eine Figur hindurch ist. Jedes andere Gatter bleibt offen, sobald alle Figuren hindurch sind. Nötig, wenn die Wege getrennt sind, sonst sperrt eine Person die andere aus.
- `zeit`: macht daraus ein Gartenlevel mit Punkten.
- `texte`: was wer ab welcher Spalte sagt. `hilfe`: Hinweise zwischen zwei Spalten. Geht ein Level in die Höhe, gilt beides mit `zeilen: [von, bis]` nur zwischen diesen Zeilen der Karte. Tasten als `{springen}`, `{kriechen}`, `{maennchen}`, `{schauen}`, `{riechen}`, `{fressen}`, `{wechseln}`, `{pfeifen}`, `{laufen}`. Ein Hinweis mit `zuZweit` zeigt diesen Text statt `text`, wenn zwei Personen spielen, mit einem leeren gar keinen. Nötig, sobald `{wechseln}` oder Folgen vorkommt.

Texte nur in Großbuchstaben und mit Zeichen aus `gemeinsam/daten/schrift.json`. Name und Einleitung stehen in `heuhunger/daten/texte/level.json`, die Reihenfolge in `heuhunger/daten/level/reihenfolge.json`.
