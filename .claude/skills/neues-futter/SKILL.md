---
name: neues-futter
description: Eine Futterart, Pflanze oder ein neues Verhalten von Futter in Heuhunger einbauen, mit Daten, Verhalten, Grafik, Sprüchen und Test. Nutzen, wenn heuhunger/daten/futter.json oder heuhunger/daten/pflanzen.json erweitert wird oder Werte von Futter geändert werden.
---

# Neues Futter

Zuerst die Frage: Welches Rätsel wird damit möglich, das mit dem Vorhandenen nicht geht? Ohne Antwort reicht ein neues Bild.

## 1. Daten

Eintrag in `heuhunger/daten/futter.json`, Form `Futterart` in `heuhunger/src/welt/typen.ts`:

| Feld | Bedeutung |
|---|---|
| `zeichen` | Zeichen in der Karte. Muss frei sein: alle Tabellen in [docs/levelkarten.md](../../../docs/levelkarten.md) ansehen |
| `stufen` | je Bissstufe Breite, Höhe, Gewicht. Ein Biss mehr als Stufen, und es ist weg |
| `bissSekunden` | Dauer eines Bisses |
| `schiebbar` | lässt sich schieben |
| `zuZweit` | ganz nur zu zweit zu schieben |
| `rollt` | rollt angestoßen bis zum Hindernis, löst die Glocke `t` aus |
| `steckt` | bleibt ganz im Loch `x` stecken |
| `bootAb` | schwimmt, ab dieser Bissstufe trägt es Figuren |
| `duftet` | überdeckt Gerüche in diesem Umkreis, in Kacheln |
| `koeder` | lockt den Saugroboter |

Pflanzen für den Garten: `heuhunger/daten/pflanzen.json` mit `zeichen`, `punkte`, wahlweise `giftig` und `blaeht`. Neue Punkte in bestehenden Gartenleveln entwerten Rekorde (MAJOR, siehe [docs/versionierung.md](../../../docs/versionierung.md)).

## 2. Verhalten

Reichen die Felder oben, ist kein Code nötig. Sonst ein neues, allgemein benanntes Feld in `Futterart`, und das Verhalten dort, wo die verwandten stehen:

- Fallen, Schwimmen, Stecken: `bewegeBrocken` in `heuhunger/src/welt/Welt.ts`
- Schieben und Tragen: `heuhunger/src/welt/Physik.ts`
- Beißen: `heuhunger/src/welt/Brocken.ts` und `fresse` in `Welt.ts`
- Roboter: `heuhunger/src/welt/Gefahren.ts`

Nach Feldern fragen, nicht nach dem Namen der Futterart. `heuhunger/src/welt/` bleibt ohne Phaser. Neues, das man sehen oder hören soll, als Ereignis melden.

## 3. Bild und Text

- Je Bissstufe ein Bild `<art>_<stufe>`, Maße gleich denen in `stufen`. Eintragen in `werkzeuge/grafik/masse.json` und `gemeinsam/daten/bilder.json`, zeichnen laut Skill `grafik`.
- Sprüche `biss_<art>` für beide Figuren in `heuhunger/daten/texte/sprueche.json`, Stimmen und Ton nach Skill `oesterreichisch`.
- Zeile in `docs/levelkarten.md`.

## 4. Test

Das Verhalten an einer kleinen eigenen Karte prüfen, so wie in `heuhunger/tests/garten.test.ts`: einmal wie gedacht, einmal der Fall, der nicht gehen darf. Dann ein Level, das es braucht (Skill `neues-level`), und `npm test`: Geänderte Werte können bestehende Lösungen brechen.
