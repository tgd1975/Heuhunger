"""Legt vergrößerte Übersichten aller Grafiken an. Aufruf: kontaktbogen.py <Zielordner>. Braucht Pillow."""
import json
import sys
from pathlib import Path
from PIL import Image

WURZEL = Path(__file__).resolve().parents[3]
QUELLE = WURZEL / "public" / "grafik"
GRUND = (206, 210, 200, 255)


def bogen(bilder, breite, mal):
    """Reihenweise von links nach rechts, in jeder Reihe unten bündig."""
    reihen, x = [[]], 4
    for im in bilder:
        if x + im.width + 4 > breite and reihen[-1]:
            reihen.append([])
            x = 4
        reihen[-1].append(im)
        x += im.width + 4
    hoch = [max(im.height for im in reihe) for reihe in reihen]
    ganz = Image.new("RGBA", (breite, sum(hoch) + 4 * (len(hoch) + 1)), GRUND)
    y = 4
    for reihe, h in zip(reihen, hoch):
        x = 4
        for im in reihe:
            ganz.alpha_composite(im, (x, y + h - im.height))
            x += im.width + 4
        y += h + 4
    return ganz.resize((ganz.width * mal, ganz.height * mal), Image.Resampling.NEAREST).convert("RGB")


def teile(datei, b):
    im = Image.open(datei).convert("RGBA")
    return [im.crop((x, 0, x + b, im.height)) for x in range(0, im.width, b)]


def main():
    ziel = Path(sys.argv[1])
    ziel.mkdir(parents=True, exist_ok=True)
    pose = json.loads((WURZEL / "gemeinsam" / "daten" / "figuren.json").read_text())["bild"]["breite"]
    bogen([p for wer in ("muffin", "brownie") for p in teile(QUELLE / f"{wer}.png", pose)], 6 * (pose + 4) + 4, 4).save(ziel / "figuren.png")
    bogen([k for d in sorted(QUELLE.glob("kacheln-*.png")) for k in teile(d, 16)], 16 * 20 + 4, 4).save(ziel / "kacheln.png")
    atlas = Image.open(QUELLE / "dinge.png").convert("RGBA")
    rahmen = [b["frame"] for b in json.loads((QUELLE / "dinge.json").read_text())["frames"].values()]
    bogen([atlas.crop((f["x"], f["y"], f["x"] + f["w"], f["y"] + f["h"])) for f in rahmen], 320, 4).save(ziel / "dinge.png")
    bogen([Image.open(d).convert("RGBA") for d in sorted(QUELLE.glob("hintergrund-*.png"))], 500, 2).save(ziel / "hintergruende.png")


if __name__ == "__main__":
    main()
