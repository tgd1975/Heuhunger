"""Hilfen für Pfeifkonzert: Fellkörper, Licht in gerasterten Stufen, Schrift, Klangstäbe, Noten.

Alles kommt ohne numpy aus, `npm run grafik` braucht nur Python 3 und Pillow.
"""
import json
import math
import random
from pathlib import Path
from PIL import Image, ImageDraw
from figuren import h as rausch
from stift import dunkler, misch, neu, umrande

B = 320
SPIEGEL = Image.Transpose.FLIP_LEFT_RIGHT
SCHRIFT = json.loads((Path(__file__).resolve().parents[2] / "gemeinsam" / "daten" / "schrift.json").read_text())["zeichen"]
TINTE = (52, 40, 58)
CREME = (250, 242, 222)
GOLD = ((112, 70, 34), (198, 138, 48), (244, 196, 84), (255, 238, 170))
HOLZ, HOLZ_HELL, HOLZ_TIEF = (150, 98, 62), (196, 140, 92), (94, 58, 42)
WARM, KALT = (1.0, 0.72, 0.38), (0.62, 0.86, 1.1)
BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))
TOENE = ("c", "d", "e", "f", "g", "a", "h", "c2")


def breite(text, mal=1):
    return (sum(len(SCHRIFT[z][0]) + 1 for z in text) - 1) * mal


def schreibe(im, x, y, text, farbe, mal=1, mitte=False, umriss=None):
    """Spielschrift, y ist die Oberkante der Großbuchstaben."""
    if mitte:
        x -= breite(text, mal) // 2
    if umriss:
        for a in (-1, 0, 1):
            for b in (-1, 0, 1):
                if a or b:
                    schreibe(im, x + a, y + b, text, umriss, mal)
    d = ImageDraw.Draw(im)
    for z in text:
        for dy, reihe in enumerate(SCHRIFT[z]):
            for dx, p in enumerate(reihe):
                if p == "#":
                    ox, oy = x + dx * mal, y + (dy - 2) * mal
                    d.rectangle((ox, oy, ox + mal - 1, oy + mal - 1), fill=farbe)
        x += (len(SCHRIFT[z][0]) + 1) * mal


class Fell:
    """Körper aus Ellipsen: jede für sich schattiert, Licht von links oben, am Ende ein Umriss um alles."""

    def __init__(self, b, h):
        self.im = neu(b, h)

    def ei(self, cx, cy, rx, ry, rampe, struppig=0.0, saat=1):
        """rampe: Schatten, Grund, Licht, Glanz"""
        px = self.im.load()
        for y in range(max(0, int(cy - ry - 1)), min(self.im.height, int(cy + ry + 2))):
            for x in range(max(0, int(cx - rx - 1)), min(self.im.width, int(cx + rx + 2))):
                u, v = (x - cx) / rx, (y - cy) / ry
                if u * u + v * v > 1:
                    continue
                licht = -0.45 * u - 0.8 * v + (rausch(x // 2, y, saat) - 0.5) * struppig
                px[x, y] = tuple(rampe[0 if licht < -0.42 else 1 if licht < 0.32 else 2 if licht < 0.68 else 3][:3]) + (255,)
        return self

    def fertig(self, umriss=0.5):
        return umrande(self.im, umriss)


def rampe(grund, tief=0.7, hell=0.22, glanz=0.42):
    return (dunkler(grund, tief)[:3], grund, misch(grund, (255, 244, 220), hell)[:3], misch(grund, (255, 250, 236), glanz)[:3])


def beleuchte(im, umgebung, lampen=(), ox=0, oy=0):
    """Licht mal Bild. umgebung: Farbe von 0 bis 1. lampen: (x, y, Reichweite, Farbe, Stärke[, Höhe zu Breite]).

    Die Übergänge sind gerasterte Stufen, damit es nach Pixelgrafik aussieht und nicht nach Weichzeichner.
    ox und oy sagen, wo das Bild im Raum liegt: So bekommt ein Ding dasselbe Licht und Raster wie die Kulisse dahinter.
    """
    breit, hoch = im.size
    daten = bytearray(im.convert("RGBA").tobytes())
    alle = [(l[0], l[1], l[2], l[3], l[4], l[5] if len(l) > 5 else 1) for l in lampen]
    for y in range(hoch):
        ry = y + oy
        raster = BAYER[ry % 4]
        zeile = [(lx, ((ry - ly) / flach) ** 2, weit, weit * weit, farbe, kraft) for lx, ly, weit, farbe, kraft, flach in alle if abs(ry - ly) / flach < weit]
        for x in range(breit):
            i = (y * breit + x) * 4
            if not daten[i + 3]:
                continue
            rx = x + ox
            streu = raster[rx % 4] / 16 * 0.9
            r, g, b = umgebung
            for lx, dy2, weit, weit2, farbe, kraft in zeile:
                d2 = (rx - lx) ** 2 + dy2
                if d2 >= weit2:
                    continue
                k = int((1 - math.sqrt(d2) / weit) * 6 + streu) / 6 * kraft
                r += k * farbe[0]
                g += k * farbe[1]
                b += k * farbe[2]
            daten[i] = min(255, int(daten[i] * r))
            daten[i + 1] = min(255, int(daten[i + 1] * g))
            daten[i + 2] = min(255, int(daten[i + 2] * b))
    return Image.frombytes("RGBA", (breit, hoch), bytes(daten))


def verlauf(b, h, oben, unten, stufen=8):
    """Senkrechter Farbverlauf in gerasterten Stufen."""
    daten = bytearray()
    for y in range(h):
        t = y / max(1, h - 1) * stufen
        farben = []
        for x in range(4):
            u = min(1, max(0, math.floor(t + BAYER[y % 4][x] / 16) / stufen))
            farben.append(bytes(int((1 - u) * a + u * z) for a, z in zip(oben, unten)) + b"\xff")
        daten += (b"".join(farben) * (b // 4 + 1))[: b * 4]
    return Image.frombytes("RGBA", (b, h), bytes(daten))


def schatten(im, x, y, b, stark=80):
    fleck = neu(*im.size)
    ImageDraw.Draw(fleck).ellipse((x - b // 2, y - 2, x + b // 2, y + 2), fill=(16, 12, 28, stark))
    im.alpha_composite(fleck)


def setze(im, bild, mitte, unten, spiegeln=False, schattig=0):
    """Stellt ein Bild mit Mitte und Unterkante hin."""
    if schattig:
        schatten(im, mitte, unten - 1, schattig)
    if spiegeln:
        bild = bild.transpose(SPIEGEL)
    ganz = neu(*im.size)
    ganz.paste(bild, (mitte - bild.width // 2, unten - bild.height))
    im.alpha_composite(ganz)


def klangstab(buchstabe, lang, an=True, breit=7):
    """Messingstab mit Loch und Buchstaben. breit: ungerade, damit der Buchstabe in der Mitte sitzt."""
    im = neu(breit, lang)
    d = ImageDraw.Draw(im)
    r, m = breit - 1, breit // 2
    tief, grund, hell, glanz = GOLD if an else ((38, 34, 52), (62, 56, 78), (74, 68, 92), (84, 78, 104))
    d.rounded_rectangle((0, 0, r, lang - 1), 1, fill=grund, outline=tief)
    d.line((1, 1, 1, lang - 2), fill=glanz)
    if m > 2:
        d.rectangle((2, 1, m - 1, lang - 2), fill=hell)
    d.line((r - 1, 1, r - 1, lang - 2), fill=misch(grund, tief, 0.5))
    d.point((m, 2), fill=tief)
    if buchstabe:
        schreibe(im, m - 1, lang - 8, buchstabe, tief if an else (120, 112, 140))
    return im


def liegender_stab(ton, breit=26, hoch=12):
    """Ein Klangstab, der wo liegt: Loch links, der Buchstabe aufrecht."""
    im = neu(breit, hoch)
    d = ImageDraw.Draw(im)
    tief, grund, hell, glanz = GOLD
    d.rounded_rectangle((0, 1, breit - 1, hoch - 2), 2, fill=grund, outline=tief)
    d.line((2, 2, breit - 3, 2), fill=glanz)
    d.line((2, 3, breit - 3, 3), fill=hell)
    d.line((2, hoch - 3, breit - 3, hoch - 3), fill=misch(grund, tief, 0.5))
    d.rectangle((3, hoch // 2 - 1, 4, hoch // 2), fill=tief)
    text = ton[0].upper()
    schreibe(im, breit // 2 + (3 if ton == "c2" else 0), 4, text, tief, mitte=True)
    if ton == "c2":  # das hohe C hat zwei Ringe
        d.line((7, 2, 7, hoch - 3), fill=tief)
        d.line((9, 2, 9, hoch - 3), fill=tief)
    return im


def note(im, x, y, farbe=(255, 232, 140), rand=(92, 56, 40)):
    """Kleine Achtelnote, x/y ist links unten."""
    d = ImageDraw.Draw(im)
    pix = ["..##.", "..#.#", "..#.#", "..#..", "###..", "###.."]
    menge = {(x + c, y - 5 + r) for r, z in enumerate(pix) for c, p in enumerate(z) if p == "#"}
    for a, b in menge:
        for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (a + i, b + j) not in menge:
                d.point((a + i, b + j), fill=rand)
    d.point(list(menge), fill=farbe)


def flocke(d, x, y, art=0, farbe=(244, 250, 255)):
    """Schneeflocke in drei Größen."""
    d.point((x, y), fill=farbe)
    if art:
        d.point([(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], fill=farbe)
    if art > 1:
        d.point([(x - 2, y - 2), (x + 2, y - 2), (x - 2, y + 2), (x + 2, y + 2), (x - 3, y), (x + 3, y), (x, y - 3), (x, y + 3)], fill=farbe)


def flocken(im, kasten, anzahl, saat, farbe=(236, 244, 255)):
    """Stehender Schnee: jede Flocke hat ihren Platz und hält Abstand."""
    r = random.Random(saat)
    d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = kasten
    da = []
    for _ in range(anzahl * 12):
        x, y = r.randrange(x0, x1), r.randrange(y0, y1)
        if len(da) >= anzahl or any(abs(x - a) + abs(y - b) < 9 for a, b in da):
            continue
        da.append((x, y))
        flocke(d, x, y, r.choice((0, 1, 1, 2)), farbe)


def funkel(d, x, y, farbe=(255, 236, 160), r=1):
    d.line((x - r, y, x + r, y), fill=farbe)
    d.line((x, y - r, x, y + r), fill=farbe)


def gross_z(im, x, y, farbe=(190, 200, 240), rand=(62, 62, 110)):
    """Ein Schnarch-Z mit Umriss, x/y ist links oben."""
    schreibe(im, x, y, "Z", farbe, umriss=rand)


def zustaende(b, h, male, namen, glut=None):
    """Alle Zustände eines Dings auf gleich großer Fläche: male(im, d, name).

    glut(im, d, name) malt, was selber leuchtet und darum kein Licht vom Raum bekommt.
    """
    bilder = {}
    for name in namen:
        im = neu(b, h)
        male(im, ImageDraw.Draw(im), name)
        if glut:
            oben = neu(b, h)
            glut(oben, ImageDraw.Draw(oben), name)
            im = (im, oben)
        bilder[name] = im
    return bilder
