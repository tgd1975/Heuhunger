"""Hatschi: was in besonderen Blasen steckt, Fundstücke, Türen."""
import math
from PIL import ImageDraw
from stift import dunkler, misch, neu, umrande

BUCHSTABEN = {
    "H": ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
    "E": ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
    "U": ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
}


def wasser(im, d, m):
    for y in range(m, im.height - 3):
        halb = int(math.sqrt(max(0, 9 ** 2 - (y - m) ** 2)))
        d.line((m - halb, y, m + halb, y), fill=(74, 150, 222, 230))
    for x in range(m - 8, m + 9):
        y = m + round(math.sin(x * 0.9) * 1.2)
        d.line((x, y - 1, x, y), fill=(196, 232, 252, 255))
    d.polygon([(m, m - 8), (m - 3, m - 3), (m + 3, m - 3)], fill=(74, 150, 222, 255))
    d.ellipse((m - 3, m - 6, m + 3, m), fill=(74, 150, 222, 255))
    d.point((m - 1, m - 4), fill=(255, 255, 255, 255))


def foehn(im, d, m):
    rot, dunkel = (232, 96, 84), (130, 40, 46)
    d.rectangle((m - 1, m, m + 2, m + 7), fill=rot, outline=dunkel)
    d.ellipse((m - 6, m - 6, m + 4, m + 3), fill=rot, outline=dunkel)
    d.rectangle((m + 2, m - 4, m + 7, m + 1), fill=(90, 98, 118), outline=(50, 54, 70))
    d.ellipse((m - 3, m - 3, m, m), fill=(255, 220, 200))


def hilfe(im, d, m):
    """Ein Herz mit Flügeln"""
    for seite in (-1, 1):
        d.polygon([(m + seite * 4, m), (m + seite * 9, m - 5), (m + seite * 9, m + 1), (m + seite * 5, m + 3)], fill=(255, 255, 255), outline=(150, 180, 210))
    d.ellipse((m - 5, m - 4, m, m + 1), fill=(236, 74, 92))
    d.ellipse((m, m - 4, m + 5, m + 1), fill=(236, 74, 92))
    d.polygon([(m - 5, m - 1), (m + 5, m - 1), (m, m + 6)], fill=(236, 74, 92))
    d.point((m - 3, m - 2), fill=(255, 220, 226))


def inhalt(was, g):
    im = neu(g, g)
    d = ImageDraw.Draw(im)
    m = g // 2
    if was in BUCHSTABEN:
        farbe = {"H": (236, 92, 92), "E": (250, 180, 60), "U": (92, 170, 92)}[was]
        for y, zeile in enumerate(BUCHSTABEN[was]):
            for x, z in enumerate(zeile):
                if z == "#":
                    d.rectangle((m - 5 + x * 2, m - 7 + y * 2, m - 4 + x * 2, m - 6 + y * 2), fill=farbe)
        # Umriss außen herum
        px = im.load()
        voll = {(x, y) for x in range(g) for y in range(g) if px[x, y][3]}
        for x, y in voll:
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if (x + a, y + b) not in voll and 0 <= x + a < g and 0 <= y + b < g:
                    px[x + a, y + b] = dunkler(farbe, 0.45)
        return im
    {"wasser": wasser, "foehn": foehn, "hilfe": hilfe}[was](im, d, m)
    return im


def fundstueck(was, g):
    im = neu(g, g)
    d = ImageDraw.Draw(im)
    if was == "shampoo":
        d.rectangle((3, 5, 10, 13), fill=(240, 112, 150))
        d.rectangle((5, 1, 8, 4), fill=(150, 60, 96))
        d.rectangle((3, 7, 10, 10), fill=(255, 226, 236))
        d.line((4, 6, 4, 12), fill=(255, 170, 200))
        return umrande(im, 0.5)
    if was == "schwamm":
        d.rounded_rectangle((0, 5, 13, 13), 2, fill=(248, 204, 84))
        for x, y in ((3, 7), (7, 9), (10, 7), (4, 11), (9, 12)):
            d.rectangle((x, y, x + 1, y), fill=(206, 146, 40))
        d.line((2, 6, 10, 6), fill=(255, 238, 160))
        return umrande(im, 0.55)
    d.ellipse((0, 6, 11, 13), fill=(252, 212, 72))  # Badeente
    d.ellipse((5, 0, 12, 7), fill=(252, 212, 72))
    d.polygon([(0, 8), (0, 5), (4, 8)], fill=(252, 212, 72))
    umrande(im, 0.58)
    d.rectangle((12, 3, 13, 4), fill=(240, 120, 48))
    d.rectangle((9, 2, 9, 3), fill=(40, 30, 40))
    d.line((3, 9, 7, 10), fill=(214, 154, 38))
    return im


def tuer(zustand, b, h):
    """zu, offen, geschafft oder dunkel (gibt es noch nicht)."""
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    holz = {"zu": (150, 112, 82), "dunkel": (92, 88, 104)}.get(zustand, (206, 148, 90))
    d.rectangle((0, 0, b - 1, h - 1), fill=dunkler(holz, 0.5))
    d.rectangle((1, 1, b - 2, h - 1), fill=holz)
    for y in (3, h // 2 + 2):
        d.rectangle((4, y, b - 5, y + h // 2 - 5), outline=dunkler(holz, 0.75))
    d.line((1, 1, 1, h - 1), fill=misch(holz, (255, 255, 255), 0.35))
    d.rectangle((b - 4, h // 2, b - 3, h // 2 + 1), fill=(244, 196, 72) if zustand not in ("zu", "dunkel") else dunkler(holz, 0.6))
    return im
