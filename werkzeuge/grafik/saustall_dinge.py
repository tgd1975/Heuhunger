"""Saustall: was vom Bett fällt, der Korb und wer da oben wirft."""
import math
from PIL import ImageDraw
from stift import FARBEN as F, dunkler, lade_muster, neu

DINGE = lade_muster("saustall")


def ding(was, b, h):
    """Unten mittig im Feld."""
    bild = DINGE[was]
    im = neu(b, h)
    im.alpha_composite(bild, ((b - bild.width) // 2, h - bild.height))
    return im


def korb(teil, b, h):
    """Geflochtener Korb, hintere Wand oder Vorderseite. Was drin liegt, steckt dazwischen."""
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    if teil == "hinten":
        d.ellipse((0, 0, b - 1, 5), fill=F["1"], outline=dunkler(F["1"], 0.7))
        return im
    for y in range(3, h):
        ein = round((y - 3) / (h - 3) * 2.4)
        for x in range(ein, b - ein):
            hell = (x // 3 + y // 2) % 2
            im.putpixel((x, y), F["4"] if hell else F["3"])
        im.putpixel((ein, y), F["2"])
        im.putpixel((b - 1 - ein, y), F["1"])
    d.line((2, h - 1, b - 3, h - 1), fill=F["1"])
    d.arc((0, 0, b - 1, 5), 0, 180, fill=F["5"])
    d.arc((0, 1, b - 1, 6), 0, 180, fill=F["2"])
    return im


def werfer(pose, b, h):
    """Von dem Kind oben sieht man nur den Schopf und die Hände."""
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    haut, hautrand, haar = (244, 196, 160, 255), (176, 116, 92, 255), (150, 84, 42, 255)
    if pose == "weg":
        return im
    m = b // 2
    hoch = 5 if pose == "schaut" else 2
    d.ellipse((m - 7, hoch, m + 7, hoch + 15), fill=haut, outline=hautrand)
    d.pieslice((m - 8, hoch - 1, m + 8, hoch + 13), 180, 360, fill=haar)
    for x, k in ((-6, 3), (-2, 4), (3, 3), (6, 2)):
        d.polygon([(m + x - 2, hoch + 2), (m + x + 2, hoch + 2), (m + x + 1, hoch - k)], fill=haar)
    d.line((m - 5, hoch + 2, m + 1, hoch + 1), fill=(192, 122, 66, 255))
    for x in (-3, 3):
        d.rectangle((m + x - 1, hoch + 8, m + x, hoch + 10), fill=F["K"])
    for x in (-10, 10):
        y = h - 5 if pose == "schaut" else 3
        if pose == "wirft":
            d.line((m + x, h - 1, m + x, y + 2), fill=(92, 142, 200, 255), width=4)
        d.ellipse((m + x - 3, y - 1, m + x + 2, y + 4), fill=haut, outline=hautrand)
    return im


def stern(b, h, phase):
    """Staubwölkchen beim Landen."""
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    for i in range(5):
        w = math.pi * i / 4
        weit = 3 + phase * 3
        x, y = b / 2 + math.cos(w) * weit, h - 3 - math.sin(w) * weit * 0.5
        r = 2.4 - phase * 0.7
        d.ellipse((x - r, y - r, x + r, y + r), fill=(236, 226, 206, 200 - phase * 50))
    return im
