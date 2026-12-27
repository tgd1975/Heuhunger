"""Zeichenhilfen: Muster aus Textdateien, schattierte Körper, Umrisse, Heu, Dunst."""
from pathlib import Path
import json
import random
from PIL import Image, ImageDraw
from figuren import h as rausch

ORT = Path(__file__).resolve().parent
FARBEN = {k: tuple(v) + (255,) for k, v in json.loads((ORT / "farben.json").read_text()).items()}
LEER = (0, 0, 0, 0)

HEU_FRISCH = [(92, 140, 64), (122, 170, 78), (150, 192, 96), (182, 208, 120), (108, 154, 70)]
HEU_ALT = [(142, 104, 50), (170, 130, 66), (196, 158, 90), (214, 182, 118), (156, 118, 58)]
HEU_GEMISCHT = [(150, 130, 60), (178, 158, 80), (200, 182, 104), (134, 150, 70), (164, 142, 66)]


def neu(b, h, farbe=LEER):
    return Image.new("RGBA", (b, h), farbe)


def lade_muster(datei):
    """Liest muster/<datei>.txt: Blöcke aus @name und Pixelzeilen."""
    bilder, name, zeilen = {}, None, []

    def fertig():
        if name:
            b = max(map(len, zeilen))
            im = neu(b, len(zeilen))
            for y, zeile in enumerate(zeilen):
                for x, c in enumerate(zeile):
                    if c != ".":
                        im.putpixel((x, y), FARBEN[c])
            bilder[name] = im

    for zeile in (ORT / "muster" / f"{datei}.txt").read_text().splitlines():
        if zeile.startswith("@"):
            name, zeilen = zeile[1:].strip(), []
        elif name and zeile.strip():
            zeilen.append(zeile.rstrip())
        elif name:
            fertig()
            name = None
    fertig()
    return bilder


def dunkler(farbe, k):
    return tuple(int(v * k) for v in farbe[:3]) + (255,)


def misch(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a[:3], b[:3])) + (255,)


def rand(maske, x, y):
    """Ist (x, y) ein Randpunkt der Menge?"""
    return any((x + a, y + b) not in maske for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))


def koerper(im, x0, y0, b, h, rampe, n=2.0):
    """Runder Körper, Licht von links oben. rampe: Umriss, Schatten, Grund, Licht, Glanz."""
    menge = {}
    for y in range(h):
        for x in range(b):
            u, v = (x + 0.5 - b / 2) / (b / 2), (y + 0.5 - h / 2) / (h / 2)
            if abs(u) ** n + abs(v) ** n <= 1.0:
                menge[x, y] = -0.45 * u - 0.8 * v
    for (x, y), licht in menge.items():
        if rand(menge, x, y):
            stufe = 0
        else:
            stufe = 1 if licht < -0.38 else 2 if licht < 0.3 else 3 if licht < 0.62 else 4
        im.putpixel((x0 + x, y0 + y), rampe[stufe] + (255,))
    return im


def umrande(im, faktor=0.55):
    """Färbt die äußersten Pixel dunkler, die Größe bleibt gleich."""
    px = im.load()
    menge = {(x, y) for y in range(im.height) for x in range(im.width) if px[x, y][3]}
    for x, y in [p for p in menge if rand(menge, *p)]:
        px[x, y] = dunkler(px[x, y], faktor)
    return im


def heuhaufen(b, h, farben, seed, dichte=1.0, form=0.8):
    """Haufen aus Halmen mit Umriss, füllt b x h und steht unten auf."""
    r = random.Random(seed)
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    dunkel = [dunkler(f, 0.72) for f in farben]

    def hoehe(x):
        return max(0.0, 1 - abs((x + 0.5 - b / 2) / (b / 2)) ** 2.2) ** form * (h - 2)

    for x in range(b):
        for y in range(h - max(1, round(hoehe(x))), h):
            im.putpixel((x, y), dunkel[int(rausch(x, y, seed) * len(dunkel))])
    for _ in range(int(b * h / 3 * dichte)):
        x = r.uniform(1, b - 2)
        q = r.random()
        y = h - 1 - q * hoehe(x)
        farbe = farben[min(len(farben) - 1, int(rausch(int(x), int(y), seed + 1) * len(farben)))]
        if q < 0.35:
            farbe = dunkler(farbe, 0.82)
        lang = r.uniform(2, max(3, b / 7))
        d.line((x, y, x + r.choice((-1, 1)) * lang, y - r.uniform(-1.5, 2.5)), fill=farbe)
    for x in range(b):  # nur einzelne Halme dürfen aus der Haufenform ragen
        hoch = h - 1 - hoehe(x) - 3 * rausch(x, 3, seed)
        for y in range(h):
            if y < hoch:
                im.putpixel((x, y), LEER)
    return umrande(im, 0.62)


def dunst(im, farbe, anteil):
    """Mischt ein ganzes Bild zur Dunstfarbe hin: hält Hintergründe zurück."""
    return Image.blend(im.convert("RGB"), Image.new("RGB", im.size, farbe), anteil).convert("RGBA")
