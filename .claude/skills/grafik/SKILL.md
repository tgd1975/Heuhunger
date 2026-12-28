---
name: grafik
description: Pixelgrafik für Heuhunger zeichnen oder ändern, also Figuren, Posen, Kacheln, Hintergründe, Dinge und Symbole über den Python-Erzeuger in werkzeuge/grafik. Nutzen, sobald sich etwas in public/grafik/ ändern soll. PNGs nie von Hand bearbeiten.
---

# Grafik

Alle PNGs in `public/grafik/` erzeugt `npm run grafik` (Python 3, Pillow). Geändert wird der Erzeuger, das Ergebnis wird mitcommittet.

## Wo was entsteht (`werkzeuge/grafik/`)

| Datei | Inhalt |
|---|---|
| `bauen.py` | ruft alles auf und speichert |
| `figuren.py` | Muffin und Brownie, Fellmuster und Posen (`POSE`) |
| `kacheln.py`, `kachelfarben.json` | 16 Kacheln je Welt, Reihenfolge in `NAMEN` |
| `hintergruende.py` | je Welt ein Hintergrund, 480 x 220 |
| `futter.py`, `dinge.py` | gerechnete Bilder |
| `muster/*.txt` | kleine Bilder als Zeichenmuster: `@name`, dann ein Zeichen je Pixel, Farben aus `farben.json` |
| `stift.py` | Hilfen: `koerper`, `umrande`, `heuhaufen`, `dunst`, `lade_muster` |
| `masse.json`, `atlas.py` | Zielgrößen und das Packen in `dinge.png` und `dinge.json` |
| `startbildschirm.py` | Titel und Kulisse |
| `auswahl.py` | Szenen für die Kacheln der Hauptseite, je Spiel zwei Bilder zu 96 x 64 |

## Neues Bild

1. Größe in `masse.json` und gleich in `gemeinsam/daten/bilder.json` eintragen. Bei Futter wie in `heuhunger/daten/futter.json`.
2. Bis etwa 16 x 16 Pixel als Muster in `muster/`, Größeres als Funktion in `futter.py` oder `dinge.py`, dort unten eintragen.
3. Blätter dürfen oben über die Zielhöhe ragen. Breite und Unterkante müssen stimmen, sonst bricht `atlas.py` ab.

Neue Pose: in `POSE` hinten anhängen und in `gemeinsam/daten/figuren.json` unter `posen` an dieselbe Stelle. Die Reihenfolge der vorhandenen bleibt. Ein Posenbild ist 44 x 36, Füße unten mittig.

## Stil

- Originalpixel, nie vergrößert, nie weichgezeichnet. Teildurchsichtig nur bei Schatten.
- Licht von links oben: heller Rand oben links, Schatten unten rechts.
- Umriss in dunkler Eigenfarbe (`umrande`), nicht in Schwarz.
- Farben aus `farben.json` und `kachelfarben.json`. Neue Farben nur, wenn keine passt.
- Rauschen nur aus `figuren.h(x, y, saat)` oder `random.Random(saat)`: Zweimal erzeugen ergibt dieselben Dateien.
- Hintergründe zurückhaltend und waagrecht nahtlos. Füllkacheln nahtlos an allen Seiten.
- Muffin: schwarz und rotbraun mit weißer Schnauze. Brownie: beige und graubraun gesprenkelt.
- Was man zum Spielen braucht, muss sich in Form unterscheiden, nicht nur in Farbe.

## Prüfen

1. `npm run grafik`, dann `git status`: Es darf sich nur ändern, was gemeint war.
2. Kontaktbogen erzeugen und **ansehen**: `python3 .claude/skills/grafik/kontaktbogen.py /tmp/bogen` legt `figuren.png`, `kacheln.png`, `dinge.png` und `hintergruende.png` vergrößert ab.
3. Achten auf: Ausgefranstes, einzelne Pixel, unklare Umrisse, Kachelfugen, zu starke Hintergründe.
4. Im Spiel ansehen (Skill `spieltest`), in jeder Welt, in der es vorkommt.
