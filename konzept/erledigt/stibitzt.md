# Konzept: Stibitzt!, die übrigen Spielarten

Stand: 2026-12-28 · Status: **umgesetzt** · betrifft `stibitzt/`, `werkzeuge/grafik/`, `gemeinsam/daten/`

Umgesetzt am 2026-12-28 in vier Stufen (PR #53, #55, #54 und der große Coup). Wo beim Bauen etwas anders geworden ist als zuerst geplant, steht unten schon der neue Stand. Das Wichtigste davon:

- **Knacken:** Ein Doppelklick am falschen Ort klirrt nur einmal. Knapp zu spät geklickt ist kein Lärm.
- **Kurbeln:** Der Abstand zum Glas gilt für die Korbmitte. Am Mac zählt eine einzelne langsame Bewegung am Rad als ganze Raste.
- **Der große Coup:** Gewechselt wird nach 9,5 statt 12 Sekunden, bei Schleichen und Leuchten nach einem Stück. Die Ansage steht länger da und auf einem Brett.

## Ziel

Zu Schnappen, Schleichen und Tragen kommen drei Spielarten für das, was eine Hand mit der Maus sonst noch können soll: einem bewegten Ziel folgen, beide Tasten und den Doppelklick, das Rad. Dazu eine Runde, in der alles durcheinander drankommt.

Nicht Ziel: Spielen ohne Maus, Gamepad, zu zweit, Nächte mit Geschichte.

## Was für alle gilt

- Eine Runde dauert 60 Sekunden. Drei Mal Lärm, und das Licht geht 2,5 Sekunden an, dann geht es weiter.
- Wie knifflig es ist, geht von 0 bis 1 und passt sich an. Zahlen mit Pfeil heißen „bei 0 → bei 1“. Alle Zahlen hier sind Startwerte.
- Am Ende stehen Treffer, Tempo und ruhige Hand. Punkte wie bisher.
- Ein Irrtum über die Bedienung ist kein Lärm, sondern gibt einen Hinweis (wie „TASTE GEDRÜCKT HALTEN!“ beim Tragen).
- Das Wort „Griff“ kommt nur im Code vor, nie in einem Text, den Spielende lesen (E-2).

## Menü

Sieben Einträge, zwei Spalten, die gemischte Runde darunter über die ganze Breite. Je Eintrag wie jetzt: Name, kurzer Text, Bestleistung, letzte Note. Pfeiltasten gehen in alle vier Richtungen. Solange eine Spielart noch nicht gebaut ist, fehlt ihr Eintrag.

```text
+----------------------------+-----------------------------+
| SCHNAPPEN                  | LEUCHTEN                    |
| SCHLEICHEN                 | KNACKEN                     |
| TRAGEN                     | KURBELN                     |
+----------------------------+-----------------------------+
| DER GROSSE COUP            ALLES DURCHEINANDER           |
+----------------------------------------------------------+
```

## Leuchten: dranbleiben

Es ist finster. Die Maus hat eine Taschenlampe, rund um den Zeiger ist es hell. Muffin kriecht zu einem Gemüse, traut sich aber nur im Licht weiter.

- **Weg:** Muffin kriecht in weichen Bögen zum Gemüse, mit wechselndem Tempo. Ist er dort, frisst er es, das ist ein Stück. Gleich liegt das nächste woanders, mindestens 110 Pixel weit weg.
- **Im Finstern** bleibt er sitzen, man sieht nur seine Augen. So findet man ihn wieder. Nach 1500 → 900 ms fiept er einmal: Lärm, und hier auch ein Fehlversuch, denn die Serie reißt. Wieder fiepen kann er erst, wenn er dazwischen im Licht war.
- **Kniffliger:** Tempo 34 → 72 Pixel in der Sekunde, Lichtkreis mit Halbmesser 30 → 17 Pixel, mehr Kurven.
- **Ruhige Hand:** wie nah der Zeiger im Schnitt an Muffin bleibt.
- **Klicken** muss man nicht, es macht auch keinen Lärm.
- **Bild:** der Tisch bei Nacht, noch einmal deutlich abgedunkelt, mit einem runden Loch aus ganzen Pixeln. Das Gemüse sieht man schwach auch im Finstern, damit man ahnt, wohin es geht.

> LEUCHTEN · MIT DEM LICHT BEI MUFFIN BLEIBEN
> ES IST FINSTER. DEINE MAUS IST DIE TASCHENLAMPE. / BLEIB MIT DEM LICHT AUF MUFFIN, DANN KRIECHT ER ZUM GEMÜSE. / SITZT ER ZU LANGE IM FINSTERN, FIEPT ER.

## Knacken: beide Tasten

Das Gemüse ist eingesperrt. Am Tisch taucht immer genau ein Behälter auf:

| Behälter | Wie er aufgeht |
|---|---|
| **Dose** | Doppelklick |
| **Lade** (ein kleines Kasterl mit einer Lade) | Klick mit der rechten Taste |

- **Falsche Taste oder daneben:** klirrt. Ein ganzer Doppelklick am falschen Ort klirrt nur einmal.
- **Doppelklick:** Der zweite Klick muss binnen 520 → 340 ms kommen. Zu langsam ist kein Lärm: Ist die Zeit um, erscheint „SCHNELLER: KLICK-KLICK!“, auch nach einem einzelnen Klick. Der verspätete Klick zählt schon wieder als erster. Wer noch mitten im Doppelklick ist, darf ihn fertig machen.
- **Am Mac** zählt Klick mit gedrückter Ctrl-Taste als rechte Taste.
- **Zeit:** Der Behälter bleibt 6 → 2,6 Sekunden, dann ist er weg und zählt als entwischt.
- **Kniffliger:** kleiner (Dose und Lade in je zwei Größen), kürzer da, engerer Takt.
- **Abwechslung:** nie öfter als dreimal hintereinander dasselbe.
- **Hilfe im Bild:** Bis zur Schwierigkeit 0,35 schwebt darüber eine kleine Maus, auf der die richtige Taste leuchtet, bei der Dose blinkt sie doppelt.
- **Geht auf:** Deckel oder Lade springt auf, das Gemüse hüpft heraus. Ein Klick zu viel auf den gerade geöffneten oder gerade entwischten Behälter tut 400 ms lang nichts.

> KNACKEN · DOSE: DOPPELKLICK, LADE: RECHTS
> DAS GEMÜSE IST EINGESPERRT. / DIE DOSE GEHT MIT EINEM DOPPELKLICK AUF, DIE LADE / MIT DER RECHTEN MAUSTASTE. DIE FALSCHE TASTE KLIRRT.
> Ergebnis: „GEKNACKT“. Spruch, wenn viel entwischt: „DIE DOSE WAR FLOTTER. DAS WIRD SCHON.“

## Kurbeln: das Rad

Von der Seite: ein hohes Küchenregal bei Nacht. Oben sitzt Brownie an der Kurbel, am Seil hängt ein Korb. Das Mausrad lässt ihn hinunter und zieht ihn herauf.

- **Ziel:** Auf einem Brett liegt Gemüse, daneben leuchtet ein Streifen. Der Korb muss im Streifen 450 ms stillhalten (1 Pixel Wackeln ist verziehen), dann rollt das Gemüse hinein: ein Stück. Das nächste Ziel kommt nach 500 ms und liegt mindestens 7 Rasten weiter oben oder unten.
- **Zu weit:** Kurz hinter dem Streifen steht ein Glas. Stößt der Korb an, klirrt es, und er schwingt dorthin zurück, wo er beim Auftauchen des Ziels gehangen ist.
- **Kniffliger:** Der Streifen reicht 10 → 5 Pixel nach oben und unten, die Korbmitte darf 14 → 6 Pixel darüber hinaus, dann stößt der Korb an. Im Bild steht das Glas deshalb 20 → 12 Pixel dahinter.
- **Rad:** Eine Raste sind 4 Pixel. Rad zu sich drehen heißt hinunter. Ein Touchpad liefert Bruchteile einer Raste, die zählen genauso. Ein einzelnes Ereignis bewegt höchstens drei Rasten. Am Mac meldet ein gerastetes Rad langsam gedreht fast nichts, dort zählt eine einzelne Bewegung mindestens als ganze Raste. Die Seite selbst darf dabei nicht rollen oder zoomen.
- **Ruhige Hand:** wie wenig man hin und her korrigiert.
- **Klicken** macht keinen Lärm, sondern gibt den Hinweis „AM MAUSRAD DREHEN!“. Wo der Zeiger steht, ist egal.

> KURBELN · KORB MIT DEM MAUSRAD STOPPEN
> DREH AM MAUSRAD, DANN FÄHRT DER KORB AUF UND AB. / HALT IHN BEIM LEUCHTENDEN STREIFEN KURZ STILL, BIS / DAS GEMÜSE DRIN IST. DAHINTER STEHT EIN GLAS.
> Lärm: „STÖSST DER KORB AN, KLIRRT ES. BEIM DRITTEN MAL“. Ergebnis: „IM KORB“.

## Der große Coup: alles durcheinander

- Alle sechs Spielarten in einer Runde. Gewechselt wird nach zwei Stück, beim Schleichen und Leuchten nach einem, denn die dauern länger. Spätestens nach 9,5 Sekunden geht es weiter, so gehen sich alle sechs in einer Runde aus. Ein angefangenes Stück kostet dabei nichts. Jede kommt einmal dran, bevor sich eine wiederholt, und nie zweimal hintereinander dieselbe. Solange das Licht an ist, wird nicht gewechselt.
- **Beim Wechsel** steht 1,5 Sekunden auf einem Brett groß der Name da und darunter der kurze Text aus dem Menü. So lange steht die Uhr, und nichts zählt. Vorher bleibt nach dem letzten Stück 0,4 Sekunden Zeit zum Zuschauen, auch da steht die Uhr.
- **Kurz vor Schluss**, unter 3 Sekunden, wird nicht mehr gewechselt.
- Lärm, Serie und Punkte laufen über den Wechsel weiter.
- **Am Ende** gibt es ein Festessen: Muffin und Brownie sitzen rund neben der Beute. Die Noten vergleichen jedes Stück mit den Werten seiner eigenen Spielart. Dazu steht da, was am wenigsten geklappt hat: „ÜB NOCH: KURBELN“. Ist nichts auffallend schlecht oder war eine Spielart zu kurz dran, um etwas zu sagen, steht nichts da.
- Er ist von Anfang an offen.

> DER GROSSE COUP · ALLES DURCHEINANDER
> ALLE SECHS SPIELARTEN, IMMER NUR KURZ. / BEI JEDEM WECHSEL STEHT GROSS DA, WAS ZU TUN IST. / WAS DU NOCH NICHT KENNST, ÜB VORHER EINZELN.
> Lärm: „DER LÄRM ZÄHLT ÜBERALL MIT. BEIM DRITTEN MAL“. Ergebnis: „BEUTE“.

## Spielstand

`best`, `noten`, `koennen` und `erklaert` bekommen neue Kennungen dazu: `leuchten`, `knacken`, `kurbeln`, `coup`. Bestehendes bleibt unverändert.

## Stufen der Umsetzung

| Stufe | Inhalt | Fertig, wenn |
|---|---|---|
| Stufe 1 (Menü und Leuchten) | Menü in zwei Spalten, Werte je Spielart in eigener Datei, Eingaben für rechte Taste und Rad bis in die Regeln, Leuchten | Die Testhand spielt Leuchten geübt und als Anfänger, alte Tests bleiben unverändert grün, Menü und Runde sind angesehen |
| Stufe 2 (Knacken) | Dose, Lade, Doppelklick, rechte Taste | Testhand wie oben, dazu Tests für falsche Taste, langsamen Doppelklick und Ctrl-Klick |
| Stufe 3 (Kurbeln) | Regal, Korb, Rad | Testhand wie oben, dazu Tests für Touchpad-Bruchteile, zu weit drehen und zu kurz stillhalten |
| Stufe 4 (Der große Coup) | Gemischte Runde, Festessen, Hinweis, was noch Übung braucht | Die Testhand spielt ihn durch, jede Spielart kommt dran, Ergebnis ist angesehen |

Stufe 2 und 3 können gleichzeitig entstehen.

## Entscheidungen

Entschieden am 2026-12-28. Offen ist nichts mehr.

| Nr. | Frage | Entscheidung |
|---|---|---|
| E-1 (Umfang) | Kommen Leuchten, Knacken, Kurbeln und die gemischte Runde? | **Ja, alles.** Die Probe mit den ersten drei passt |
| E-2 („Griff“) | Wie heißen die Spielarten nach außen? | **Nicht „Griff“**: „versteht niemand, was das heißen soll“. Jede steht mit ihrem Namen da |
| E-3 (Dauer) | Nächte mit Geschichte oder kurze Runden? | **Kurze Runden**, 60 Sekunden |
| E-4 (Tablet) | Auch mit dem Finger? | **Nein**, nur ein Hinweis |
| E-5 (Fiepen) | Was, wenn jemand zu lange warten muss? | **Einmal fiepen, das ist Lärm** |
