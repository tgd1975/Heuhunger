"""Hilfen für die Entwurfsbilder: Schrift, Fellkörper, Licht, Klangstäbe. Nichts davon kommt so ins Spiel."""
import json
import math
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw

WURZEL = next(p for p in Path(__file__).resolve().parents if (p / "werkzeuge" / "grafik").is_dir())
sys.path.insert(0, str(WURZEL / "werkzeuge" / "grafik"))
from figuren import h as rausch  # noqa: E402
from stift import dunkler, misch, neu, umrande  # noqa: E402

B, H = 320, 180
SPIEGEL = Image.Transpose.FLIP_LEFT_RIGHT
SCHRIFT = json.loads((WURZEL / "gemeinsam" / "daten" / "schrift.json").read_text())["zeichen"]
TINTE = (52, 40, 58)
CREME = (250, 242, 222)
GOLD = ((112, 70, 34), (198, 138, 48), (244, 196, 84), (255, 238, 170))
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16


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


def blase(im, x, y, zeilen, zu):
    """Sprechblase, x/y ist links oben, zu ist der Punkt, auf den sie zeigt."""
    b, h = max(map(breite, zeilen)) + 9, len(zeilen) * 8 + 5
    d = ImageDraw.Draw(im)
    zx, zy = zu
    if x <= zx <= x + b or not y <= zy <= y + h:
        kante, fuss = y + h if zy > y else y, min(max(zx, x + 8), x + b - 8)
        zipfel, naht = [(fuss - 4, kante), (fuss + 4, kante), (zx, zy)], (fuss - 3, kante, fuss + 3, kante)
    else:
        kante, fuss = x + b if zx > x else x, min(max(zy, y + 7), y + h - 7)
        zipfel, naht = [(kante, fuss - 3), (kante, fuss + 3), (zx, zy)], (kante, fuss - 2, kante, fuss + 2)
    d.polygon(zipfel, fill=CREME, outline=TINTE)
    d.rounded_rectangle((x, y, x + b, y + h), 3, fill=CREME, outline=TINTE)
    d.line(naht, fill=CREME)
    for i, z in enumerate(zeilen):
        schreibe(im, x + 5, y + 4 + i * 8, z, TINTE)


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
                px[x, y] = tuple(rampe[0 if licht < -0.42 else 1 if licht < 0.32 else 2 if licht < 0.68 else 3]) + (255,)
        return self

    def fertig(self, umriss=0.5):
        return umrande(self.im, umriss)


def rampe(grund, tief=0.7, hell=0.22, glanz=0.42):
    return (dunkler(grund, tief)[:3], grund, misch(grund, (255, 244, 220), hell)[:3], misch(grund, (255, 250, 236), glanz)[:3])


def beleuchte(im, umgebung, lampen=()):
    """Licht mal Bild. umgebung: Farbe von 0 bis 1. lampen: (x, y, Reichweite, Farbe, Stärke[, Höhe zu Breite]).

    Die Übergänge sind gerasterte Stufen, damit es nach Pixelgrafik aussieht und nicht nach Weichzeichner.
    """
    a = np.asarray(im.convert("RGBA")).astype(float)
    hoch, breit = a.shape[:2]
    y, x = np.mgrid[0:hoch, 0:breit]
    raster = BAYER[y % 4, x % 4]
    licht = np.ones((hoch, breit, 3)) * np.array(umgebung)
    for lx, ly, weit, farbe, kraft, *rest in lampen:
        flach = rest[0] if rest else 1
        nah = np.clip(1 - np.hypot(x - lx, (y - ly) / flach) / weit, 0, 1)
        stufe = np.floor(nah * 6 + raster * 0.9) / 6
        licht += stufe[..., None] * kraft * np.array(farbe)
    a[..., :3] = np.clip(a[..., :3] * licht, 0, 255)
    return Image.fromarray(a.astype("uint8"), "RGBA")


def verlauf(b, h, oben, unten, stufen=8):
    """Senkrechter Farbverlauf in gerasterten Stufen."""
    y, x = np.mgrid[0:h, 0:b]
    t = np.floor(y / max(1, h - 1) * stufen + BAYER[y % 4, x % 4]) / stufen
    t = np.clip(t, 0, 1)[..., None]
    f = (1 - t) * np.array(oben) + t * np.array(unten)
    return Image.fromarray(np.dstack([f, np.full((h, b), 255.0)]).astype("uint8"), "RGBA")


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
    d.rectangle((2, 1, m - 1, lang - 2), fill=hell)
    d.line((r - 1, 1, r - 1, lang - 2), fill=misch(grund, tief, 0.5))
    d.point((m, 2), fill=tief)
    if buchstabe:
        schreibe(im, m - 1, lang - 8, buchstabe, tief if an else (120, 112, 140))
    return im


TOENE = "CDEFGAHC"
SCHRITT = 24  # so breit ist das Feld eines Klangstabs, am kleinen Handy sind das 50 Pixel


def leiste(im, da, gepfiffen="", wort="", klingt=(), offen=False, pad=False):
    """Unten im Bild: die Oktave als Klangstäbe, daneben die vier Töne der Melodie, rechts das Pfeifheft. da: welche Töne man hat."""
    d = ImageDraw.Draw(im)
    oben = H - 30
    d.rectangle((0, oben, B, H), fill=(40, 28, 40))
    d.rectangle((0, oben, B, oben + 3), fill=(120, 78, 52))
    d.line((0, oben, B, oben), fill=(176, 122, 78))
    d.line((0, oben + 4, B, oben + 4), fill=(24, 16, 28))
    for i, z in enumerate(TOENE):
        x, lang, an = 11 + i * SCHRITT, 23 - i, i in da
        d.line((x + 5, oben + 3, x + 5, oben + 5), fill=(196, 150, 92))
        if i in klingt:
            d.rounded_rectangle((x - 4, oben + 5, x + 14, oben + 6 + lang), 3, fill=(150, 104, 62))
        im.alpha_composite(klangstab(z if an else "", lang, an, 11), (x, oben + 5))
        if pad:
            d.ellipse((x + 10, oben + 8, x + 20, oben + 18), fill=(250, 242, 222) if an else (96, 88, 108), outline=(30, 20, 34))
            schreibe(im, x + 15 + (i < 4), oben + 11, "◀▲▶▼XYBA"[i], TINTE, mitte=True)
    for i in range(4):
        x = 208 + i * 14
        d.rounded_rectangle((x, oben + 7, x + 11, oben + 19), 2, fill=(62, 46, 62), outline=(120, 92, 92))
        if i < len(gepfiffen):
            d.rounded_rectangle((x, oben + 7, x + 11, oben + 19), 2, fill=GOLD[2], outline=GOLD[0])
            schreibe(im, x + 5, oben + 11, gepfiffen[i], GOLD[0], mitte=True)
    if wort:
        schreibe(im, 235, oben + 22, wort, GOLD[2], mitte=True)
    heftknopf(im, 278, oben + 7, offen)


def heftknopf(im, x, y, offen=False):
    """Das Pfeifheft zum Antippen."""
    d = ImageDraw.Draw(im)
    if offen:
        d.rounded_rectangle((x - 4, y - 2, x + 34, y + 22), 3, fill=(150, 104, 62))
    d.rectangle((x, y + 1, x + 30, y + 19), fill=(92, 58, 92), outline=(30, 20, 34))
    for r in (0, 15):
        d.rectangle((x + 1 + r, y, x + 14 + r, y + 17), fill=CREME, outline=(150, 128, 112))
        for k in range(3):
            d.line((x + 3 + r, y + 4 + k * 4, x + 11 + r - k, y + 4 + k * 4), fill=(170, 150, 140))
    d.line((x + 15, y, x + 15, y + 18), fill=(120, 96, 92))


def ziel(im, x1, y1, x2, y2):
    """Goldene Eckerl um das, worauf man pfeift."""
    d = ImageDraw.Draw(im)
    for rand, farbe in ((1, GOLD[0]), (0, GOLD[3])):
        for x, sx in ((x1, 5), (x2, -5)):
            for y, sy in ((y1, 5), (y2, -5)):
                for xa, ya, xb, yb in ((x, y, x + sx, y), (x, y, x, y + sy)):
                    d.rectangle((min(xa, xb) - rand, min(ya, yb) - rand, max(xa, xb) + rand, max(ya, yb) + rand), fill=farbe)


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
