"""Erzeugt alle PNGs in public/grafik. Aufruf: npm run grafik (braucht Python 3 und Pillow)."""
from pathlib import Path
from PIL import Image
from figuren import POSE, draw
import startbildschirm as start

ZIEL = Path(__file__).resolve().parents[2] / "public" / "grafik"
BREITE, HOEHE = 44, 36  # Bildgröße einer Pose, muss zu daten/figuren.json passen


def bogen(bilder, b, h):
    """Legt Bilder nebeneinander, unten mittig ausgerichtet."""
    im = Image.new("RGBA", (b * len(bilder), h))
    for i, bild in enumerate(bilder):
        im.alpha_composite(bild, (i * b + (b - bild.width) // 2, h - bild.height))
    return im


def main():
    ZIEL.mkdir(parents=True, exist_ok=True)
    for wer in ("muffin", "brownie"):
        bogen([draw(wer, p) for p in POSE], BREITE, HOEHE).save(ZIEL / f"{wer}.png")
    start.bg.save(ZIEL / "start-kulisse.png")
    start.fg.save(ZIEL / "start-vordergrund.png")
    bogen(start.L, 28, 36).save(ZIEL / "start-titel.png")
    bogen([start.rstufe(k) for k in range(7)], 28, 36).save(ZIEL / "start-r.png")
    start.schild().save(ZIEL / "start-schild.png")
    bogen([start.bueschel(True), start.bueschel(False)], 28, 14).save(ZIEL / "heubueschel.png")


if __name__ == "__main__":
    main()
