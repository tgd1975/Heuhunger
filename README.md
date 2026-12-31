# Muffin und Brownie

Browserspiele mit zwei Meerschweinchen. Teil 1 ist **Heuhunger**, dazu kommen **Kuckuck im Heu** (flinke Finger an den Spieltasten), **Zehn Pfoten** (tippen lernen), **Hatschi!** (Seifenblasen gegen den Lurch), **Stibitzt!** (Gemüse holen mit der Maus), **Saustall!** (Kinderzimmer aufräumen, eine Woche mit zehn Tagen) und **Pfeifkonzert** (ein Adventure: Melodien pfeifen, damit es endlich 18 Uhr wird).

## Heuhunger

Ein Jump-and-Run im Browser. Putztag: Das Gehege ist leer und das Heu ist weg. Die Meerschweinchen Muffin und Brownie machen sich auf die Suche. Muffin ist vorsichtig und kriecht unter fast alles, Brownie ist neugierig und macht Männchen. Anfangs sind sie allein unterwegs, später kommen sie nur zu zweit weiter. Spielen zwei Personen, sind beide von Anfang an dabei: In Welt 1 geht Muffin unten und Brownie oben.

- **Spielen:** https://tgd1975.github.io/MuffinUndBrownie/
- **Vorschau** auf den Stand in Arbeit: https://tgd1975.github.io/MuffinUndBrownie/vorschau/

## Steuerung

| | Tastatur | Gamepad | Handy, Tablet |
|---|---|---|---|
| Laufen | Pfeile oder A, D | Stick oder Steuerkreuz | ◀ ▶ |
| Springen | Leertaste | A | SPRUNG |
| Kriechen (Muffin) | Pfeil runter oder S | Stick runter | DUCKEN |
| Männchen (Brownie) | Pfeil hoch oder W | Stick hoch | MANDL |
| Halten: Muffin schaut (unter einem Dach), Brownie schnuppert | E | B oder RB | SCHAU, RIECH |
| Fressen | F | X | FRISS |
| Figur wechseln | Q | Y | TAUSCH |
| Pfeifen: Folgen oder Warten | R | LB | PFIFF |
| Menü | P oder Esc | Start | Pausezeichen |
| Ton aus und an | M | in der Pause | Lautsprecher |

Zu zweit an einem Gerät (sobald man allein bis 4-4 durchgespielt hat, dann von 1-1 an) hat jede Person ihren eigenen Platz:

| | Linke Tasten | Rechte Tasten | Gamepad | Tablet |
|---|---|---|---|---|
| Laufen | A, D | ← → | Stick oder Steuerkreuz | ◀ ▶ |
| Springen | W | ↑ | A | SPRUNG |
| Ducken, Männchen | S | ↓ | Stick runter | DUCKEN, MANDL |
| Halten: Schauen, Riechen | E | Punkt | B | SCHAU, RIECH |
| Fressen | Q | Strich | X | FRISS |
| Pfeifen | R | rechte Umschalttaste | LB | PFIFF |

Die Belegung steht in `heuhunger/daten/belegung.json` und `heuhunger/daten/knoepfe.json`.

## Entwicklung

Braucht Node 22.12 oder neuer. Für die Grafik zusätzlich Python 3 mit Pillow.

```sh
npm ci
npm run dev      # Entwicklungsserver, ?level=2-2 springt in ein Level, ?frei=1 öffnet alle
npm test         # spielt jedes Level einmal durch
npm run build    # Typprüfung und Build nach dist/
npm run grafik   # erzeugt public/grafik neu
```

## Aufbau

| Ordner | Inhalt |
|---|---|
| `heuhunger/src/welt` | Spielregeln und Physik, ohne Grafik |
| `heuhunger/src/szenen`, `heuhunger/src/darstellung`, `heuhunger/src/oberflaeche` | Bildschirme, Welt, Tafeln |
| `heuhunger/src/eingabe`, `gemeinsam/ton` | Geräte, Musik und Geräusche |
| `heuhunger/daten` | Level, Texte, Werte |
| `heuhunger/tests` | Lösungstests und Datenprüfungen |
| `werkzeuge` | Grafik-Erzeuger, Release-Skripte |

## Mehr

- [Levelkarten](docs/levelkarten.md): Zeichen und Felder
- [Ablauf](docs/ablauf.md): vom Zweig bis zum Release
- [Versionen](docs/versionierung.md): welche Zahl wann steigt
- [Änderungen](CHANGELOG.md)
