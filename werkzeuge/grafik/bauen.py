"""Erzeugt alle PNGs in public/grafik. Aufruf: npm run grafik (braucht Python 3 und Pillow)."""
import json
from pathlib import Path
from PIL import Image
from atlas import als_json, packe
import auswahl
from dinge import dinge
from figuren import POSE, draw
from futter import futter
import hatschi
import hintergruende
import kacheln
import kuckuck
import pfeifkonzert
import pfoten
import saustall
import startbildschirm as start
import stibitzt

DATEN = Path(__file__).resolve().parents[2] / "gemeinsam" / "daten"
ZIEL = Path(__file__).resolve().parents[2] / "public" / "grafik"
BREITE, HOEHE = 44, 36  # Bildgröße einer Pose, muss zu gemeinsam/daten/figuren.json passen


def pruefe_posen():
    """Die Reihenfolge der Bilder muss zu gemeinsam/daten/figuren.json passen."""
    daten = json.loads((DATEN / "figuren.json").read_text())
    if daten["posen"] != list(POSE) or daten["bild"] != {"breite": BREITE, "hoehe": HOEHE}:
        raise SystemExit("gemeinsam/daten/figuren.json passt nicht zu POSE in figuren.py")


def bogen(bilder, b, h):
    """Legt Bilder nebeneinander, unten mittig ausgerichtet."""
    im = Image.new("RGBA", (b * len(bilder), h))
    for i, bild in enumerate(bilder):
        im.alpha_composite(bild, (i * b + (b - bild.width) // 2, h - bild.height))
    return im


def symbol():
    """Brownies Kopf vierfach vergrößert auf Wiesengrün, für den Browser-Reiter."""
    im = Image.new("RGBA", (24, 24), (168, 212, 96, 255))
    im.alpha_composite(draw("brownie", "stehen").crop((18, -5, 40, 19)), (2, 0))
    return im.resize((96, 96), Image.Resampling.NEAREST)


def appsymbol(kante):
    """Das Symbol am Startbildschirm des Handys. Android schneidet es rund zu, darum ist rundherum mehr Wiese."""
    im = Image.new("RGBA", (32, 32), (168, 212, 96, 255))
    im.alpha_composite(draw("brownie", "stehen").crop((12, -9, 44, 23)))
    return im.resize((kante, kante), Image.Resampling.NEAREST)


def main():
    ZIEL.mkdir(parents=True, exist_ok=True)
    pruefe_posen()
    for wer in ("muffin", "brownie"):
        bogen([draw(wer, p) for p in POSE], BREITE, HOEHE).save(ZIEL / f"{wer}.png")
    symbol().save(ZIEL / "symbol.png")
    for kante in (192, 512):
        appsymbol(kante).save(ZIEL / f"app-{kante}.png")
    for welt in kacheln.WELTEN:
        bogen(kacheln.kacheln(welt), kacheln.K, kacheln.K).save(ZIEL / f"kacheln-{welt}.png")
        hintergruende.WELTEN[welt]().save(ZIEL / f"hintergrund-{welt}.png")
    bild, rahmen = packe({**futter(), **dinge()})
    bild.save(ZIEL / "dinge.png")
    (ZIEL / "dinge.json").write_text(als_json(rahmen))
    start.bg.save(ZIEL / "start-kulisse.png")
    start.fg.save(ZIEL / "start-vordergrund.png")
    bogen(start.L, 28, 36).save(ZIEL / "start-titel.png")
    bogen([start.rstufe(k) for k in range(7)], 28, 36).save(ZIEL / "start-r.png")
    start.schild().save(ZIEL / "start-schild.png")
    bogen([start.bueschel(True), start.bueschel(False)], 28, 14).save(ZIEL / "heubueschel.png")
    for name, im in kuckuck.bilder(bogen).items():
        im.save(ZIEL / f"kuckuck-{name}.png")
    pfoten.baue(ZIEL)
    hatschi.baue(ZIEL)
    pfeifkonzert.baue(ZIEL)
    saustall.baue(ZIEL)
    stibitzt.baue(ZIEL, bogen)
    auswahl.baue(ZIEL)


if __name__ == "__main__":
    main()
