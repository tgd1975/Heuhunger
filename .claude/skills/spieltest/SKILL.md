---
name: spieltest
description: Heuhunger im Browser ausprobieren und Bildschirmfotos ansehen, mit direktem Sprung in ein Level. Nutzen nach Änderungen an Szenen, Darstellung, Eingabe, Oberfläche, Grafik oder Levelkarten, und wenn jemand wissen will, wie etwas aussieht.
---

# Spieltest

Die Tests in `heuhunger/tests/` prüfen die Regeln, nicht das Bild. Was man sieht, hier prüfen.

## Starten

`npm run dev` (vorher ansehen, ob schon einer läuft: Vite lässt je Projekt nur einen Entwicklungsserver zu und nennt dann dessen Adresse). Den eigenen Server am Schluss beenden, fremde nicht.

Nur im Entwicklungsserver, nicht im fertigen Build (`heuhunger/src/dev/pruefhilfen.ts`):

| Adresse | Wirkung |
|---|---|
| `?level=2-2` | springt in dieses Level |
| `?frei=1` | alle Level offen |
| `?szene=karte` | zeigt eine Szene: `karte`, `rekord`, `abspann`, `beitritt`, `gartenwahl` (`&garten`, `&punkte=42`) |
| `&zuzweit=1` | mit `level` oder `szene`: zu zweit an der Tastatur, Muffin links, Brownie rechts. `pads`: zwei Gamepads, `tablet`: Knöpfe auf beiden Seiten |
| `&wett=1` | dazu im Garten Wettfressen statt gemeinsamer Ernte |

In der Konsole gibt `heuhunger.welt` die laufende Simulation, etwa `heuhunger.welt.figur.x`.

## Bildschirmfotos

Mit Python und Playwright: [foto.py](foto.py)

```sh
python3 .claude/skills/spieltest/foto.py http://localhost:5173/heuhunger /tmp/foto.png --level 2-2 --tasten "ArrowRight:800 Space:300"
```

`--groesse 844x390 --touch` stellt ein Handy im Querformat nach. Das Programm meldet Fehler der Seite und den Ort der Figur. Das Bild danach **ansehen**.

## Worauf achten

- Fehler in der Konsole, fehlende Bilder (dann erscheinen Rechtecke mit dunklem Rand)
- Texte: abgeschnitten, von Knöpfen verdeckt, länger als die Blase
- scharfe, gleich große Pixel bei jeder Fenstergröße
- alle Größen: 1280x720, 1024x768 mit Touch, 844x390 mit Touch. Bei 390x844 mit Touch darf nur das Schild „Dreh das Handy!“ zu sehen sein (`gemeinsam/rahmen/drehen.ts`)
- Tastennamen in Hinweisen passen zum benutzten Gerät
- geänderte Level: einmal von Anfang bis Ziel, einmal absichtlich falsch

Gamepad und Klang lassen sich so nicht beurteilen. Das offen sagen und einen Menschen darum bitten.
