"""Die Stiege mit den acht Buchstaben, 320 x 150. Oben spannt Frau Masche ihr Netz."""
import math
from PIL import ImageDraw
from figuren import h as rausch
from pfeifkonzert_leute import masche
from pfeifkonzert_mittel import (GOLD, HOLZ, HOLZ_HELL, HOLZ_TIEF, KALT, beleuchte, misch, neu, note, schreibe, zustaende)

NAME = "stiege"
B, H = 320, 150
LICHT = dict(umgebung=(0.5, 0.44, 0.66), lampen=[(222, 26, 120, (1, 0.78, 0.44), 0.85), (302, 48, 54, KALT, 0.5)])
LICHT_JE = {}
OHNE_LICHT = set()

# die Stufen: ab x 28 je 34 breit, die Tritte bei diesen Höhen (dazu passt "weg" in raeume/stiege.json)
STUFE_X, STUFE_B = 28, 34
TRITTE = (134, 122, 109, 97, 85, 72, 60, 48)
# Ecke links oben des Netzes (120 x 92, unten mittig auf 240/92) und seine Mitte darin
NETZ_B, NETZ_H, NETZ_MX, NETZ_MY = 120, 92, 52, 30


def _tapete(grund, muster, bis):
    im = neu(B, H, grund + (255,))
    d = ImageDraw.Draw(im)
    for x in range(0, B, 20):
        d.rectangle((x, 0, x + 9, bis), fill=misch(grund, (255, 255, 255), 0.12))
        for y in range(8 + (x // 20 % 2) * 11, bis - 8, 22):
            d.point([(x + 5, y - 2), (x + 7, y), (x + 5, y + 2), (x + 3, y), (x + 5, y)], fill=muster)
    return im


def kulissen():
    im = _tapete((150, 134, 160), (112, 84, 130), 146)
    d = ImageDraw.Draw(im)
    for i, (x, y) in enumerate(((22, 40), (66, 24))):  # Bilder an der Wand
        d.rectangle((x, y, x + 26, y + 22), fill=GOLD[1], outline=GOLD[0])
        d.rectangle((x + 3, y + 3, x + 23, y + 19), fill=((116, 156, 170), (196, 150, 120))[i])
        d.polygon([(x + 4, y + 18), (x + 11, y + 8), (x + 20, y + 18)], fill=((84, 120, 110), (150, 96, 84))[i])
    d.rectangle((0, 146, B, H), fill=(96, 70, 74))
    for i, oben in enumerate(TRITTE):
        x = STUFE_X + i * STUFE_B
        d.rectangle((x, oben, B, 149), fill=misch(HOLZ, (60, 36, 40), 0.18 + i * 0.02))
        d.rectangle((x, oben, B, oben + 2), fill=HOLZ_HELL)
        d.line((x, oben + 3, B, oben + 3), fill=HOLZ_TIEF)
        d.line((x, oben + 3, x, (TRITTE[i - 1] if i else 146)), fill=HOLZ_TIEF)
    im = beleuchte(im, **LICHT)
    for i, oben in enumerate(TRITTE):  # die Buchstaben hat der Gugelhupf eingeritzt, man muss sie lesen können
        x = STUFE_X + i * STUFE_B + STUFE_B // 2
        schreibe(im, x, oben + 6, "CDEFGAHC"[i], (236, 196, 134), mitte=True, umriss=(58, 32, 34))
    return {"stiege": im}


def _tuer(im, d, name):
    """34 x 48: die Dachbodentür oben, unten mittig auf 300/48."""
    d.rectangle((0, 0, 33, 47), fill=(116, 78, 60), outline=(66, 40, 38))
    if name == "zu":
        for x in (11, 22):
            d.line((x, 1, x, 46), fill=(84, 54, 46))
        d.ellipse((3, 22, 6, 25), fill=GOLD[2], outline=GOLD[0])
    else:
        d.rectangle((2, 2, 31, 47), fill=(44, 36, 62))
        breit = 24 if name == "spalt" else 7
        d.polygon([(31 - breit, 2), (31, 2), (31, 47), (31 - breit, 47)], fill=(116, 78, 60), outline=(66, 40, 38))
        if name == "spalt":
            d.line((18, 3, 18, 46), fill=(84, 54, 46))
            d.ellipse((10, 22, 13, 25), fill=GOLD[2], outline=GOLD[0])


def _tuer_glut(im, d, name):
    d.line((1, 46, 32, 46), fill=(180, 214, 240))  # kaltes Licht unter der Tür
    if name == "spalt":
        d.polygon([(2, 2), (6, 2), (6, 46), (2, 46)], fill=(214, 236, 255))
        d.line((1, 47, 14, 47), fill=(214, 236, 255))
    elif name == "offen":
        d.polygon([(2, 2), (23, 2), (23, 46), (2, 46)], fill=(120, 150, 206))
        d.polygon([(5, 46), (9, 20), (17, 20), (22, 46)], fill=(178, 206, 242))


def _netz_linien():
    """Alle Fäden des Netzes als Strecken (x1, y1, x2, y2, quer)."""
    mx, my, weit = NETZ_MX, NETZ_MY, 58
    strahlen = [i * math.pi / 7 + 0.12 for i in range(14)]
    laenge = [weit * (0.86 + 0.3 * rausch(i, 5, 2)) for i in range(14)]
    linien = [(mx, my, mx + math.cos(a) * l, my + math.sin(a) * l * 0.92, False) for a, l in zip(strahlen, laenge)]
    for k in range(1, 8):
        for i in range(14):
            j = (i + 1) % 14
            p = [(mx + math.cos(strahlen[n]) * laenge[n] * k / 8.4, my + math.sin(strahlen[n]) * laenge[n] * 0.92 * k / 8.4) for n in (i, j)]
            mitte = ((p[0][0] + p[1][0]) / 2 * 0.95 + mx * 0.05, (p[0][1] + p[1][1]) / 2 * 0.95 + my * 0.05)
            linien += [(*p[0], *mitte, True), (*mitte, *p[1], True)]
    return linien


def _teile(linie):
    """Schneidet eine Strecke an der Mitte des Netzes, damit sich die Hälften getrennt raffen lassen."""
    x1, y1, x2, y2, quer = linie
    if (x1 - NETZ_MX) * (x2 - NETZ_MX) >= 0:
        return [linie]
    t = (NETZ_MX - x1) / (x2 - x1)
    y = y1 + (y2 - y1) * t
    return [(x1, y1, NETZ_MX, y, quer), (NETZ_MX, y, x2, y2, quer)]


def _netz(im, d, name):
    """ganz, oder wie ein Vorhang gerafft: offen1 halb, offen2 ganz."""
    rest = {"ganz": 1.0, "offen1": 0.55, "offen2": 0.22}[name]
    farbe = (226, 226, 240)
    linien = [t for l in _netz_linien() for t in _teile(l)]
    for x1, y1, x2, y2, quer in linien:
        if (x1 + x2) / 2 < NETZ_MX:
            x1, x2 = x1 * rest, x2 * rest
        else:
            x1, x2 = NETZ_B - 1 - (NETZ_B - 1 - x1) * rest, NETZ_B - 1 - (NETZ_B - 1 - x2) * rest
        d.line((x1, y1, x2, y2), fill=misch(farbe, (120, 110, 150), 0.25) if quer else farbe)
    if name != "ganz":  # die Raffbänder
        for x in (int(NETZ_MX * rest * 0.6), int(NETZ_B - 1 - (NETZ_B - NETZ_MX) * rest * 0.6)):
            d.line((x - 6, NETZ_MY + 12, x + 6, NETZ_MY + 8), fill=(214, 92, 96), width=2)
            d.ellipse((x - 2, NETZ_MY + 8, x + 2, NETZ_MY + 12), fill=(230, 140, 116), outline=(96, 44, 52))


def _lampion(im, d, name):
    d.line((9, 0, 9, 8), fill=(70, 50, 60))


def _lampion_glut(im, d, name):
    """brennt, hell (mit Hof) und dunkel (fast aus): Muffin dreht am Licht."""
    grund, rand, rippe = {"brennt": ((255, 210, 110), (170, 96, 56), (236, 170, 80)),
                          "hell": ((255, 244, 190), (236, 170, 80), (255, 214, 120)),
                          "dunkel": ((132, 92, 84), (92, 56, 56), (112, 74, 70))}[name]
    d.ellipse((1, 7, 17, 22), fill=grund, outline=rand)
    for x in (5, 9, 13):
        d.line((x, 9, x, 20), fill=rippe)
    d.rectangle((6, 6, 12, 7), fill=(150, 70, 56))
    d.rectangle((7, 22, 11, 23), fill=(150, 70, 56))
    if name == "hell":  # Strahlen rundherum
        for a, b, c, e in ((0, 8, 1, 9), (17, 9, 17, 8), (0, 22, 1, 21), (17, 21, 17, 22), (0, 15, 0, 14), (17, 14, 17, 15)):
            d.line((a, b, c, e), fill=(255, 250, 220))


def _stufenlicht(im, d, name):
    """34 x 6: eine Stufe leuchtet, unten mittig drei Bildpunkte unter dem Tritt."""


def _stufenlicht_glut(im, d, name):
    if name == "weg":
        return
    d.rectangle((0, 2, 33, 4), fill=GOLD[3])
    d.line((0, 3, 33, 3), fill=(255, 250, 220))
    for x in range(2, 34, 5):
        d.point([(x, 0), (x + 2, 1), (x + 1, 5)], fill=GOLD[2])


def _faden(im, d, name):
    """24 x 74, von der Decke herunter: die zwei Fäden, an denen Frau Masche zupft. ruhig, laut (weit), leise (kaum)."""
    for nr, x in enumerate((6, 18)):
        an = (name == "laut" and nr == 0) or (name == "leise" and nr == 1)
        if an:
            weit = 4 if name == "laut" else 1
            punkte = [(x + round(math.sin(y / 72 * math.pi) * math.sin(y / 3.4) * weit), y) for y in range(0, 73)]
            d.line(punkte, fill=(255, 244, 200))
        else:
            d.line((x, 0, x, 72), fill=(214, 214, 232))
        d.rectangle((x - 1, 71, x + 1, 73), fill=((236, 214, 170), (206, 98, 84))[nr])


def _faden_glut(im, d, name):
    if name == "laut":
        for r in (3, 6):
            d.arc((12 - r, 56 - r, 12 + r, 56 + r), 320, 40, fill=GOLD[3])
        note(im, 13, 46)
    elif name == "leise":
        for y in (52, 56, 60):
            d.point((14, y), fill=(196, 206, 255))


def dinge():
    spinne = {}
    for art in ("strickt1", "strickt2", "zupft", "schaut"):
        spinne[art] = masche(art)
    return {
        "tuer-stiege": zustaende(34, 48, _tuer, ("zu", "offen", "spalt"), _tuer_glut),
        "netz": zustaende(NETZ_B, NETZ_H, _netz, ("ganz", "offen1", "offen2")),
        "lampion": zustaende(18, 24, _lampion, ("brennt", "hell", "dunkel"), _lampion_glut),
        "stufenlicht": zustaende(34, 6, _stufenlicht, ("an", "weg"), _stufenlicht_glut),
        "faden": zustaende(24, 74, _faden, ("ruhig", "laut", "leise"), _faden_glut),
        "masche": spinne,
    }
