"""Stibitzt!: Küchentisch bei Nacht und bei Licht, die Maus als Zeiger, Geschirr von oben, Schüssel, Titel.

Die Maße stehen in stibitzt/daten/bilder.json, damit Bild und Spiel zusammenpassen.
"""
import json
import math
import random
from PIL import ImageDraw
from figuren import h as rausch
from kuckuck import titel
from stift import ORT, dunkler, misch, neu, umrande

MASSE = json.loads((ORT.parents[1] / "stibitzt" / "daten" / "bilder.json").read_text())
BREITE, HOEHE = 320, 180
BRETT = 36
HOLZ = [(198, 148, 92), (190, 140, 86), (204, 156, 100), (186, 138, 84), (196, 146, 90)]
NACHT, MOND = (28, 36, 84), (150, 176, 226)
GRAU, GRAU_HELL, GRAU_TIEF = (150, 152, 166), (190, 192, 204), (112, 112, 130)
ROSA, ROSA_TIEF, AUGE = (244, 164, 172), (206, 118, 132), (40, 36, 48)


def tisch_hell():
    """Bretter mit Maserung, Fugen und ein paar Bröseln."""
    im = neu(BREITE, HOEHE)
    d, r = ImageDraw.Draw(im), random.Random(31)
    for i in range(HOEHE // BRETT):
        farbe = HOLZ[i % len(HOLZ)]
        oben = i * BRETT
        d.rectangle((0, oben, BREITE, oben + BRETT - 1), fill=farbe)
        for _ in range(46):
            x, y, lang = r.randrange(-20, BREITE), oben + r.randrange(2, BRETT - 2), r.randrange(8, 34)
            d.line((x, y, x + lang, y), fill=misch(farbe, dunkler(farbe, 0.8), r.uniform(0.25, 0.6)))
        d.line((0, oben, BREITE, oben), fill=misch(farbe, (255, 236, 200), 0.35))
        d.line((0, oben + BRETT - 1, BREITE, oben + BRETT - 1), fill=dunkler(farbe, 0.62))
        stoss = r.randrange(40, BREITE - 40)
        d.line((stoss, oben, stoss, oben + BRETT - 1), fill=dunkler(farbe, 0.7))
    for _ in range(26):
        im.putpixel((r.randrange(BREITE), r.randrange(HOEHE)), (232, 204, 150, 255))
    return im


def mondlicht(x, y):
    """Fenster mit Kreuz, schräg auf den Tisch geworfen. Liefert 0 bis 1."""
    u, v = x - 0.55 * y - 96, y - 26
    if not (0 <= u < 112 and 0 <= v < 128):
        return 0.0
    return 0.0 if 52 <= u < 59 or 60 <= v < 66 else 1.0


def tisch_nacht(hell):
    im = hell.copy()
    for y in range(HOEHE):
        for x in range(BREITE):
            p = im.getpixel((x, y))
            dunkel = misch(p, NACHT, 0.7)
            im.putpixel((x, y), misch(dunkel, MOND, 0.13) if mondlicht(x, y) else dunkel)
    return im


def maus(gedrueckt):
    """Schaut nach links oben, die Nase ist die Zeigerspitze."""
    b, h = MASSE["maus"]["breite"], MASSE["maus"]["hoehe"]
    im = neu(b, h)
    for y in range(h):
        for x in range(b):
            lang, quer = (x + y) / math.sqrt(2), (x - y) / math.sqrt(2)
            # Vorn spitz, hinten rund.
            halb = 1.0 + lang * 0.58 if lang < 7 else math.sqrt(max(0, 1 - ((lang - 9.5) / 8.2) ** 2)) * 5.4
            if abs(quer) <= halb and lang < 17.4:
                im.putpixel((x, y), (GRAU_HELL if quer > 1.6 and lang > 3 else GRAU_TIEF if quer < -3 else GRAU) + (255,))
    umrande(im, 0.5)
    d = ImageDraw.Draw(im)
    for ox, oy in ((7, 1), (1, 7)):
        d.ellipse((ox, oy, ox + 4, oy + 4), fill=(74, 72, 88))
        d.rectangle((ox + 1, oy + 1, ox + 3, oy + 3), fill=ROSA_TIEF if gedrueckt else ROSA)
    for x, y in ((5, 3), (3, 5)):
        im.putpixel((x, y), AUGE + (255,))
    d.rectangle((0, 0, 1, 1), fill=ROSA)
    # Tastenrille und Rad: Sie ist ja doch eine Computermaus.
    for i in (7, 8, 9):
        im.putpixel((i, i), (96, 98, 116, 255))
    im.putpixel((8, 8), (252, 212, 72, 255) if gedrueckt else (74, 72, 88, 255))
    return im


def geschirr(art):
    """Ein Glas oder Häferl genau von oben."""
    b = MASSE["geschirr"]["breite"]
    rand, licht, inhalt, tief = {
        "glas": ((140, 176, 206), (226, 244, 255), (84, 112, 150), (66, 90, 128)),
        "milch": ((150, 184, 210), (232, 246, 255), (232, 234, 238), (196, 202, 216)),
        "kakao": ((214, 108, 84), (250, 178, 146), (124, 80, 58), (98, 60, 46)),
    }[art]
    im, m = neu(b, b), b // 2
    for y in range(b):
        for x in range(b):
            r, schraeg = math.hypot(x - m, y - m), x + y - 2 * m
            if r <= 7.3:
                farbe = dunkler(rand, 0.5)[:3] if r > 6.4 else (licht if schraeg < -3 else rand) if r > 4.6 else tief if schraeg < -2 else inhalt
                im.putpixel((x, y), farbe + (255,))
    im.putpixel((m + 2, m + 2), licht + (255,))
    return im


def schuessel():
    b, h = MASSE["schuessel"]["breite"], MASSE["schuessel"]["hoehe"]
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    d.ellipse((1, 4, b - 2, h - 1), fill=(56, 84, 108))
    d.ellipse((0, 0, b - 1, h - 5), fill=(56, 84, 108))
    d.ellipse((1, 1, b - 2, h - 6), fill=(150, 200, 216))
    d.arc((1, 1, b - 2, h - 6), 170, 300, fill=(222, 244, 246))
    d.ellipse((5, 4, b - 6, h - 9), fill=(74, 116, 140))
    d.ellipse((7, 7, b - 8, h - 9), fill=(98, 146, 168))
    for i in range(6, b - 6, 7):  # Tupfen an der Wand
        y = h - 4 - round(5 * (abs(i - b / 2) / (b / 2)) ** 2.4)
        if rausch(i, 1, 5) > 0.1:
            d.point((i, y), fill=(222, 244, 246))
    return im


def baue(ziel, bogen):
    hell = tisch_hell()
    m, g = MASSE["maus"], MASSE["geschirr"]
    alle = {
        "tisch-hell": hell,
        "tisch-nacht": tisch_nacht(hell),
        "maus": bogen([maus(name == "gedrueckt") for name in m["bilder"]], m["breite"], m["hoehe"]),
        "geschirr": bogen([geschirr(name) for name in g["bilder"]], g["breite"], g["hoehe"]),
        "schuessel": schuessel(),
        "titel": titel("STIBITZT!"),
    }
    for name, im in alle.items():
        im.save(ziel / f"stibitzt-{name}.png")
