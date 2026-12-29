# Konzept: Saustall!

Stand: 2026-12-28 · Status: **umgesetzt** · betrifft `saustall/`, `gemeinsam/`, `hatschi/`, `start/`, `werkzeuge/grafik/`

Umgesetzt am 2026-12-28 in vier Stufen, die letzte in drei Teilen (PR #36, #41, #48, #61, #62 und die Bestenlisten). Wo beim Bauen etwas anders geworden ist als geplant, steht es unten bei den Stufen. Das Wichtigste davon:

- **Vor dem ersten Tag** wird die Steuerung auf einer Tafel erklärt, das war nicht geplant (Wunsch nach dem Probespielen).
- **Gegeneinander** waren schon in der Probe alle Tage offen, und so ist es geblieben.
- **Saugroboter:** Er ist flacher und schmäler als gedacht, sonst käme Muffin kaum drüber.
- **Musik:** Es gibt keine neue, der Endspurt nimmt das vorhandene Stück `finale`.

Sechstes Spiel der Reihe. Im Kinderzimmer räumt jemand das Stockbett auf, und zwar so, dass alles hinunterfliegt. Dann fällt auch noch das Wort „Saustall“. Muffin und Brownie nehmen das persönlich, holen einen Korb und fangen an.

> MUFFIN: DA KOMMT EINE SOCKE. UND NOCH EINE.
> BROWNIE: DIE ZWEITE PASST NICHT DAZU.
> MUFFIN: DIE ZWEITE PASST NIE DAZU.

## Entschieden

| Nr. | Frage | Entscheidung (2026-12-28) |
|---|---|---|
| E-1 | Spielform | Es regnet vom Stockbett. 10 Level, allein, miteinander und gegeneinander |
| E-2 | Name | Saustall! |
| E-3 | Rahmen | Eine Woche in einem Zimmer |
| E-4 | Unters Bett stopfen | Erlaubt, kostet nur Punkte |
| E-5 | Schwierigkeit | Nach dem Probespielen: Es ist schwer und bleibt es. Die Spiele der Reihe sind verschieden, da darf ein schwereres dabei sein |
| E-6 | Was an späteren Tagen bleibt | Gezielt gemischt: Montag, Dienstag und Donnerstag bleiben, wie sie sind. Ab Freitag bringt jeder Tag seine Neuigkeit und höchstens ein, zwei Bekannte dazu |
| E-7 | Was der Saugroboter schluckt | Gilt als weg, bringt aber keine Punkte. Er kommt höchstens dreimal am Tag |
| E-8 | Auswahl der Tage | Zwei Spalten zu fünf Tagen mit vollem Namen. Untertitel, Punkte und Urteil stehen unten für den gewählten Tag |
| E-9 | Woran man ein gesperrtes Möbel erkennt | Das Kind sitzt davor oder darauf und telefoniert mit der Oma |

Vorbilder sind „Kaboom!“ (1981) für das Fangen und „Klax“ (1990) für das Sortieren im Stapel.

## Eine Runde

1. Oben im Stockbett wackelt etwas an der Kante, dann fällt es. So sieht man kurz vorher, wohin man laufen muss.
2. Muffin oder Brownie fängt es mit dem Korb. Darin ist Platz für **fünf Dinge**, eines über dem anderen.
3. Vor dem passenden Möbel wird eingeräumt. Heraus kommt immer nur **das oberste Ding**, und mit ihm alles direkt darunter, was ins selbe Möbel gehört.
4. Was niemand fängt, bleibt am Boden liegen. Man kann es später aufheben.
5. Nach etwa einer Minute ist das Bett leer. Zehn Sekunden bleiben noch für den Rest, dann geht die Tür auf.

Gefangen ist also schnell etwas. Die Kunst ist, es in der richtigen Reihenfolge zu fangen.

```text
########################################
#  1250 PUNKTE     DIENSTAG      0:42  #
#                                      #
#===== STOCKBETT ========\o/===========#
#         w                            #    w Wäsche
#                  z                   #    z Zeichnen und Basteln
#    m                        l        #    m Mist
#                 w                    #    l Leckerli
#                 z                    #
# KKKK          [KORB]            SSSS #    K Wäschekasten
# KKKK   XX     MUFFIN  bbbbbbb   SSSS #    X Mistkübel   S Schubladen
########################################    b unterm Bett
```

Skizze, nicht maßstäblich. Zu sehen ist das Zimmer von der Seite, auf einem Bild von 320 x 180.

## Wohin damit

| Was fällt | Wohin | Wie es fällt |
|---|---|---|
| **Wäsche:** Socken, Leiberl, Haube | Wäschekasten | Pendelt langsam herunter |
| **Zeichnen und Basteln:** Stifte, Kleber, Papier | Schubladen | Stifte fallen gerade und schnell, Papier segelt zur Seite |
| **Mist:** Taschentuch, leeres Sackerl | Mistkübel | Gerade, mittleres Tempo |
| **Spielzeug:** Ball, Bauklotz, Aufziehauto | Spielzeugkiste | Springt am Boden noch einmal hoch |
| **Leckerlis:** Karottenstück, Salatblatt, Gurkenschale | in den Mund | Gerade, mittleres Tempo |

- **Leckerlis** kommen nicht in den Korb, sie werden sofort gefressen. Danach popcornt die Figur ein paar Sekunden: Sie ist schneller, und nichts wirft sie um.
- **Erkennbar ohne Farbe:** Über jedem Möbel hängt eine Zeichnung mit einem Ding, das hineingehört. Das Möbel, in das das oberste Ding im Korb passt, geht auf und bekommt einen Pfeil.

## Steuerung

Laufen, springen, ducken und ein Knopf, gleich belegt wie in Hatschi!. Der Knopf heißt immer „weg mit dem obersten Ding“, je nachdem, wo man steht:

| Wo | Was der Knopf macht |
|---|---|
| **vor dem passenden Möbel** | Einräumen, mit allem Gleichen direkt darunter |
| **vor dem falschen Möbel** | Nichts, das Möbel klappert nur |
| **vor dem Bett** | Das oberste Ding darunterstopfen |
| **sonst im Zimmer** | In Blickrichtung werfen. Zu zweit fängt es die andere Figur. Allein fängt man inzwischen etwas anderes und hat so umsortiert |

| Figur | Was sie besser kann |
|---|---|
| **Muffin** | Kriecht und hebt dabei auf, was am Boden liegt, ohne stehen zu bleiben |
| **Brownie** | Springt höher und macht im Stehen Männchen. So fängt sie Dinge früher. Aufheben kann sie nur im Stehen |

Jedes Level geht mit beiden.

Vor dem ersten Tag erklärt eine Tafel die Steuerung, passend zum Gerät: je einmal für Muffin, für Brownie, fürs Miteinander und fürs Gegeneinander. Danach steht sie in der Pause und in der Hilfe.

## Punkte und Urteil

| Was | Punkte |
|---|---|
| Einräumen, 1 bis 5 gleiche Dinge auf einmal | 50, 100, 200, 400, 800 für das jeweils nächste Ding |
| Leckerli | 50 |
| Unters Bett gestopft | 50 Abzug je Ding |
| Liegt am Ende noch da oder ist noch im Korb | 100 Abzug je Ding |

Unter null geht es nicht. Am Ende schaut jemand bei der Tür herein:

- **BLITZBLANK:** Nichts liegt mehr da.
- **NA GUT:** Höchstens ein Fünftel liegt noch da. Der nächste Tag geht auf.
- **SAUSTALL:** Noch einmal.

Was unterm Bett ist, gilt als aufgeräumt. Es kostet Punkte, sonst nichts. Auch BLITZBLANK geht damit noch.

> BROWNIE: UNTERM BETT IST AUCH AUFGERÄUMT.

Alle Zahlen sind Startwerte für die Probe.

## Die drei Spielarten

Alle drei verwenden dieselben zehn Level und sind von Anfang an offen. Bestenlisten gibt es je Level für Muffin allein, Brownie allein und miteinander, dazu eine über alle Tage. Sie funktionieren wie in Hatschi!, kommen aber als eigene Tafel nach der Abrechnung und nur, wenn man hineinkommt. Sie beginnen leer, alte Bestleistungen bleiben daneben erhalten.

### Allein

Man sucht sich Muffin oder Brownie aus.

### Miteinander

- Ein Zimmer, zwei Körbe, und es fällt etwa um die Hälfte mehr herunter.
- Der Wäschekasten steht ganz links, die Schubladen stehen ganz rechts. Wer sich absprechen kann, bleibt auf einer Seite und wirft das Falsche hinüber.
- Was eine Figur wirft und die andere aus der Luft fängt, zählt beim Einräumen doppelt, aber nur einmal je Ding. Im Korb sieht man ihm das an, und es bleibt doppelt, auch wenn es noch einmal fliegt oder am Boden landet. Was vorher den Boden berührt oder von einem vollen Korb abspringt, gilt nicht als zugeworfen.
- Ein Wurf fliegt hier fast durch das halbe Zimmer, viel weiter als allein.
- Über dem Pfeil am Möbel steht M oder B, damit man weiß, für wessen Korb er gilt.
- Punkte und Urteil gehören beiden zusammen. Der nächste Tag geht wie allein ab NA GUT auf, mit eigenem Fortschritt.
- Stehen beide unter demselben Ding, fängt es, wessen Korb es zuerst erreicht. Bei Gleichstand bekommt es, wer näher dran ist. Die Figuren stehen einander nicht im Weg.

### Gegeneinander

- Ein Klebeband teilt das Zimmer in der Mitte. Jede Seite hat ihre eigenen Möbel, unters Bett kommt man von beiden Seiten.
- Auf beiden Seiten fällt dasselbe, zur selben Zeit und gespiegelt. Glück entscheidet also nicht.
- Wer drei oder mehr gleiche Dinge auf einmal einräumt, schickt der anderen Seite Mist hinüber: ein Stück bei drei, zwei bei vier, drei bei fünf. In den letzten zehn Sekunden kommt nichts mehr hinüber.
- Jeder Tag geht an die Seite mit mehr Punkten. Wer die ganze Woche spielt, spielt um den Wochensieg.
- Zur Wahl stehen die ganze Woche oder ein einzelner Tag. Die Woche läuft durch alle vorhandenen Tage, nach jedem steht der Stand da, etwa 2:1.
- Ein unentschiedener Tag zählt für niemanden. Haben beide gleich viele Tage, entscheiden die Punkte der ganzen Woche. Sind auch die gleich, bleibt es unentschieden.
- Eine angefangene Woche wird nicht gespeichert.

```text
########################################
#  LINKS 850       DIENSTAG  RECHTS 700#
#                                      #
#===== STOCKBETT ===\o/================#
#       w           |           w      #
#                   |                  #
#   z               |               z  #
#                   |                  #
# KKKK XX SSSS  bbbb|bbbb  SSSS XX KKKK#
#      MUFFIN       |       BROWNIE    #
########################################
```

> BEI GLEICHSTAND: UNENTSCHIEDEN. BEIDE HABEN ANGEFANGEN.

## Die Woche

Werktags ein Level, ab Freitag zwei. Jedes bringt genau eine Neuigkeit.

| Level | Tag im Spiel | Kennung | Was los ist | Neu | Bekanntes dazu (E-6) |
|---|---|---|---|---|---|
| 1 | MONTAG | `montag` | Das Turnsackerl ist explodiert | Wäsche, Mist, Leckerli | |
| 2 | DIENSTAG | `dienstag` | Basteln für die Schule | Schubladen, Papier segelt davon | |
| 3 | MITTWOCH | `mittwoch` | Jause im Bett | Der Saugroboter | |
| 4 | DONNERSTAG | `donnerstag` | Alle Kisten ausgeleert | Spielzeug und die Spielzeugkiste | |
| 5 | FREITAG | `freitag` | Übernachtungsbesuch | Zwei werfen gleichzeitig | Saugroboter |
| 6 | FREITAGNACHT | `freitagnacht` | Polsterschlacht im Finstern | Pölster, denen man ausweichen muss | Zwei Werfer |
| 7 | SAMSTAG | `samstag` | Das Fest wird vorbereitet | Luftballons, die ganz langsam sinken | Saugroboter |
| 8 | SAMSTAGABEND | `samstagabend` | Geburtstagsfest | Die Einzelsocke hupft wieder aus dem Korb | Zwei Werfer, Luftballons |
| 9 | SONNTAG | `sonntag` | Die Oma hat angerufen | Möbel gehen zwischendurch zu | Polster |
| 10 | SONNTAGMITTAG | `sonntagmittag` | Die Oma steht vor der Tür | Alles auf einmal | Alles außer der Nacht |

Mittwoch hat die Möbel vom Dienstag, ab Freitag stehen alle da.

- **Auswahl:** Alle Tage stehen auf einem Bildschirm (E-8), noch nicht gebaute gar nicht. Ein Tag ist offen, wenn der Tag davor geschafft ist oder wenn man ihn selbst schon geschafft oder mit Punkten gespielt hat. So verliert niemand den Donnerstag, wenn der Mittwoch dazukommt.
- **Zwei werfen gleichzeitig:** Oben stehen zwei Kinder, und immer wieder fallen zwei Dinge zur selben Zeit. Etwa jedes vierte Ding kommt so zu zweit, mindestens 60 Pixel auseinander. Beide zu fangen ist nicht immer möglich, dann liegt eben etwas.
- **Nacht:** Nur die Kulisse ist finster, bis auf das Licht aus den Fenstern. Figuren, Dinge, Möbel, Schilder, Pfeile und Warnungen bleiben hell. Schwer macht es der Polster, nicht das Suchen.
- **Luftballon:** Gehört zum Spielzeug und sinkt so langsam, dass man ihn einplanen muss.
- **Möbel gehen zu:** Immer nur eines auf einmal, etwa vier Sekunden lang und mit Vorwarnung (E-9). Der Knopf klappert dann nur. Das Bett bleibt offen.
- **Sonntag, Mittag:** Alles kommt noch einmal, aber nacheinander und nie zwei Störenfriede zugleich.

Nach dem Sonntagmittag kommt ab NA GUT jedes Mal der Abspann, allein und miteinander, nach Abrechnung und Bestenliste. Jeder Druck führt eine Zeile weiter, Esc gleich zum Schluss, von dort geht es zur Auswahl. Darin schaut die Oma als Einzige unters Bett. Sie sagt nichts und schiebt noch ein Zuckerlpapier dazu.

## Wer stört

| Wer | Was passiert |
|---|---|
| **Saugroboter** | Fährt am Boden durch und schluckt bis zu vier Dinge. Die sind weg, bringen aber keine Punkte. Wer nicht drüberspringt, dem kippt der Korb um. |
| **Polster** | Fällt breit und schwer. Trifft er, kippt der Korb um. Am Boden löst er sich in Federn auf. |
| **Einzelsocke** | Zählt als Wäsche. Liegt sie zu lange im Korb, hupft sie heraus und läuft davon. |

Kippt der Korb um, liegt alles rundherum am Boden. Herzen gibt es keine, verloren geht nur Zeit.

- **Ankündigung:** Jeder Störenfried ist vorher zu sehen und zu hören: der Saugroboter am Rand, der Polster an der Bettkante, die Einzelsocke zappelt im Korb.
- **Nach dem Umkippen** ist die Figur etwa 40 Schritte lang erschrocken und lässt sich nicht steuern, danach 90 Schritte geschützt. Wer gerade ein Leckerli gefressen hat, den wirft nichts um. Was herausfällt, springt weg wie von einem vollen Korb: Doppeltes bleibt doppelt, aber nichts davon gilt als zugeworfen.
- **Saugroboter:** Kommt höchstens dreimal am Tag (E-7), fährt einmal quer durch und verschwindet. Leckerli schluckt er auch. Beide Figuren kommen aus dem Stand und im Laufen drüber, dafür ist er flach genug. Gegeneinander kommt er von der Außenwand und verschwindet am Klebeband. In der Abrechnung steht, wie viel er geschluckt hat.
- **Polster:** Trifft er Figur oder Korb, kippt der Korb um. Er lässt sich nicht fangen und nicht aufräumen, er zählt nirgends mit.
- **Einzelsocke:** Hupft auch aus der Mitte des Stapels, der Rest rutscht nach. Am Boden läuft sie vor den Figuren davon, aufheben kann man sie trotzdem. Sie bleibt im Zimmer und zählt am Ende wie jedes andere Ding. Man erkennt sie an Ringeln und Augen.
- **Gegeneinander** bekommt jede Seite ihren eigenen Störenfried, gleichzeitig und gespiegelt. Miteinander gibt es einen für beide.

## Was schon da ist und was fehlt

| Schon da | Neu |
|---|---|
| Muffin und Brownie von der Seite in `gemeinsam/`, mit allen nötigen Posen: laufen, kriechen, Männchen, springen, fressen, popcornen, Schreck | Korb mit sichtbarem Stapel |
| Hintergrund „kinderzimmer“ als Vorlage | Zimmer mit Stockbett, vier Möbel offen und zu, Wochentage |
| Musikstück „kinderzimmer“ | Musik für den Endspurt |
| Schrift, Holztafel, Töne, Speicher, Rahmen | Rund 20 Dinge, Polster, Luftballon |
| Saugroboter und Einzelsocke als bekannte Figuren | Regeln: Stapel, Einräumen, Bett, Urteil, Duell |

Der Ordner heißt `saustall/`. Regeln laufen als Simulation ohne Phaser, mit Zufall aus fester Saat: Dasselbe Level wirft immer dasselbe herunter, damit Bestenlisten fair bleiben. Auf Hatschi! greift das Spiel nicht zu. Was beide brauchen, etwa Teile der Eingabe, wandert vorher nach `gemeinsam/`.

## Was schiefgehen kann

| Risiko | Wie wahrscheinlich | Was dann |
|---|---|---|
| Gegeneinander wird es eng: 160 Pixel je Seite, eine Figur ist 36 breit, ab Donnerstag stehen vier Möbel da | mittel | Schmälere Möbel oder kleinere Figuren. Zeigt sich in der Probe, bevor viel gezeichnet ist |
| Zehn Level fühlen sich gleich an | mittel | Jeder Tag braucht seine eigene Neuigkeit, nicht nur mehr Tempo |
| „Nur das oberste“ ist für Jüngere zu streng | gering | Montag kommt mit zwei Möbeln aus und lässt Zeit zum Begreifen |

## Stufen der Umsetzung

| Stufe | Inhalt | Fertig, wenn |
|---|---|---|
| Stufe 1 (Probe) | Montag, Dienstag und Donnerstag allein, dazu Donnerstag gegeneinander | Tests lösen die Level mit beiden Figuren, und es macht beim Spielen Spaß |
| Stufe 2 (Nachstellen) | Korbgröße, Punkte, Platz im Duell, Klang. Leichter wird es nicht (E-5) | Der volle Korb fühlt sich riskant an, aber nicht lästig |
| Stufe 3 (Zu zweit) | Miteinander und gegeneinander fertig, mit Wochensieg | Tests spielen beide Arten durch |
| Stufe 4a (Mittwoch bis Freitag) | Umkippen, Saugroboter, zwei Werfer, Polster, Nacht, Auswahl für zehn Tage | Mittwoch, Freitag und Freitagnacht haben Lösungstests in allen Spielarten. Tests zeigen: Beide springen über den Saugroboter, weichen dem Polster aus, und beim Umkippen geht nichts verloren. Der Regen der alten Tage ist unverändert, alte Spielstände behalten ihre Tage |
| Stufe 4b (Wochenende) | Luftballon, Einzelsocke, Möbel gehen zu, das Finale | Alle zehn Level haben Lösungstests in allen Spielarten, und jede Neuigkeit hat ihren eigenen Test |
| Stufe 4c (Bestenlisten und Abspann) | Bestenlisten mit Namen, Abspann mit der Oma, Musik für den Endspurt | Wer den Sonntagmittag schafft, sieht den Abspann. Wer unter die besten fünf kommt, steht in der Liste |

**Stufe 2 (Nachstellen)** ist erledigt: Nach dem Probespielen, auch zu zweit, passt es so (2026-12-28).

**Stand Stufe 4a:** Mittwoch, Freitag und Freitagnacht sind gebaut. Zwei Abweichungen vom Plan: Getroffen wird man vom Saugroboter nur unter 9 Pixeln Höhe und auf 28 Pixeln Breite (gedacht waren etwa 12 und 32), weil Muffin mit 20 Pixeln Sprunghöhe aus dem Stand sonst kaum drüberkommt. Und was er beim Umrennen selbst verstreut, schluckt er in derselben Durchfahrt nicht, sonst wäre es weg, bevor man es aufheben kann.

**Stand Stufe 4b:** Die zehn Tage sind da. Dazugekommen ist, was der Plan offen gelassen hat: Die Einzelsocke bleibt rund sechs Sekunden im Korb, die letzten anderthalb davon zappelt sie, und wer sie wieder aufhebt, stellt die Uhr neu. Wird sie im letzten Moment eingeräumt, ist sie weg. Den Saugroboter überlebt sie nicht, er schluckt sie wie alles, was liegt. Unter den letzten vier Dingen eines Tages ist kein Luftballon, sonst wartet man am Ende nur. Und am Sonntagmittag zählt die Einzelsocke nicht als Störenfried für „nie zwei zugleich“: Das gilt für Saugroboter, Polster und gesperrte Möbel.

**Stand Stufe 4c:** Bestenlisten, Schluss und die Musik für den Endspurt sind da. Festgelegt ist dabei, was der Plan offen gelassen hat: Die Liste eines Tags kommt nach dem Druck auf der Abrechnung, egal was man dort gewählt hat, und danach geht es so weiter wie gewählt. Nach dem geschafften Sonntagmittag steht auf der Abrechnung nur WEITER, weil ohnehin der Schluss folgt. In den Listen zum Nachschauen stehen zuerst alle Tage zusammen, dann je zwei Tage auf einer Seite. Im Endspurt spielt das vorhandene Stück `finale`, in der Pause wieder `kinderzimmer`. Neue Musik gibt es keine. Die Namenseingabe, die Rangliste und die Listenspalte liegen für alle Spiele in `gemeinsam/`.

## Geprüft und nicht genommen

| Form | Vorbild | Idee |
|---|---|---|
| Schleppzug | „Flicky“, „Pac-Man“ | Alles Eingesammelte hängt als Zug hinten dran |
| Schieben | „Sokoban“ | Ruhige Knobelräume, Dinge ans Ziel schieben |
| Kasten packen | „Tetris“ | Gewand lückenlos in die Fächer schlichten |
| Aufziehtiere | „ChuChu Rocket!“, „Lemmings“ | Spielzeug mit Pfeilen in die Kisten lenken |
| Aufräummaschine | „The Incredible Machine“ | Eine Kettenreaktion bauen |
