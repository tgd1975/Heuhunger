"""Frisches Heu: der Haufen am Ziel und der Heusack.

Altes Heu ist braun, klein und rund (futter.py). Frisches ist gelbgrün, groß und stachelig, mit
Halmen, die vom Scheitel nach außen fallen, und mit Blüten.
"""
import math
import random
from PIL import Image, ImageDraw
from stift import FARBEN as F, LEER, dunkler, neu, rand

UMRISS = (78, 78, 32)
TIEF = (112, 114, 38)
GELB = [(146, 148, 50), (188, 188, 64), (224, 216, 98), (248, 242, 162)]
GRUEN = [(96, 134, 50), (136, 176, 66), (178, 210, 98)]
JUTE = [(88, 58, 44), (164, 118, 74), (198, 152, 100), (222, 180, 126), (242, 208, 158)]
WEISS, ROSA = (F["W"], F["Y"]), ((236, 134, 190), (255, 226, 240))


def kontur(r, b, h, oben, zacken, laengen, form, einzug):
    """Haufenform als Vieleck, aus dem rundum Halmspitzen stehen."""
    mitte, rx, ry = b / 2, b / 2 - einzug, h - 1 - oben

    def ort(t):
        c, s = -math.cos(t), math.sin(t)
        k = (abs(c) ** form + abs(s) ** form) ** (-1 / form)
        return mitte + c * k * rx, h - 1 - s * k * ry

    punkte = [(einzug, h - 1)]
    for i in range(zacken):
        x, y = ort(math.pi * (i + 0.5) / zacken)
        w = math.atan2(y - (h - 1) + ry * 0.15, x - mitte) + r.uniform(-0.5, 0.5)
        lang = r.choice(laengen)
        punkte += [(x + math.cos(w) * lang, min(h - 1, y + math.sin(w) * lang)), ort(math.pi * (i + 1) / zacken)]
    return punkte + [(b - einzug - 1, h - 1)]


def haufen(b, h, saat, oben=6, zacken=19, laengen=(3, 4, 5, 6), form=1.6, einzug=4, dichte=0.14):
    """Heuhaufen b x h. Jeder Halm hat eine dunkle Unterkante, damit er einzeln zu sehen ist."""
    r = random.Random(saat)
    vorlage = Image.new("1", (b, h))
    ImageDraw.Draw(vorlage).polygon(kontur(r, b, h, oben, zacken, laengen, form, einzug), fill=1)
    menge = {(x, y) for y in range(h) for x in range(b) if vorlage.getpixel((x, y))}

    def licht(x, y):
        return -0.6 * (x - b / 2) / (b / 2) - 0.8 * ((y - oben) / (h - oben) - 0.6)

    im = neu(b, h)
    for x, y in menge:
        im.putpixel((x, y), GELB[0 if licht(x, y) < 0 else 1] + (255,))
    d = ImageDraw.Draw(im)
    orte = sorted(menge)
    for _ in range(int(b * h * dichte)):
        x, y = r.choice(orte)
        hell = licht(x, y) + r.uniform(-0.3, 0.3)
        w = math.pi / 2 - (x - b / 2) / (b / 2) * 1.25 + r.uniform(-0.3, 0.3)
        lang = r.uniform(5, 11)
        dx, dy = math.cos(w) * lang / 2, math.sin(w) * lang / 2
        halm = [(round(x - dx), round(y - dy)), (round(x + dx), round(y + dy))]
        if any(p not in menge for p in halm):
            continue
        if r.random() < 0.3:
            farbe = GRUEN[0 if hell < -0.35 else 1 if hell < 0.2 else 2]
        else:
            farbe = GELB[0 if hell < -0.5 else 1 if hell < -0.12 else 2 if hell < 0.35 else 3]
        d.line([(x, y + 1) for x, y in halm], fill=TIEF if hell < 0.1 else GELB[0])
        d.line(halm, fill=farbe)
    for y in range(h):
        for x in range(b):
            if (x, y) not in menge:
                im.putpixel((x, y), LEER)
            elif rand(menge, x, y):
                im.putpixel((x, y), UMRISS + (255,))
    return im


def bluete(im, x, y, farben):
    d = ImageDraw.Draw(im)
    d.point([(x - 1, y + 1), (x + 1, y + 1), (x, y + 2)], fill=GRUEN[0])
    d.point([(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], fill=farben[0])
    d.point((x, y), fill=farben[1])


def ziel_heu():
    im = haufen(48, 36, 4)
    for x, y, farben in ((17, 19, WEISS), (33, 24, WEISS), (25, 12, ROSA), (12, 29, ROSA)):
        bluete(im, x, y, farben)
    return im


def jutesack():
    """Sackleib ohne Heu: oben eingezogen, unten bauchig, mit Falten, Zipfeln und Grasetikett."""
    im = neu(56, 64)
    menge = {}
    for y in range(27, 64):
        t = (y - 27) / 36
        halb = 18.5 + 6 * math.sin(min(1.0, t * 1.25) * math.pi / 2) - (max(0.0, t - 0.86) * 14)
        for x in range(56):
            u = (x + 0.5 - 28) / halb
            if abs(u) <= 1:
                menge[x, y] = u
    for x, y in ((3, 61), (4, 61), (3, 62), (4, 62), (5, 62), (3, 63), (4, 63), (5, 63)):  # Zipfel unten
        menge[x, y], menge[55 - x, y] = -0.8, 0.9
    for (x, y), u in menge.items():
        stufe = 3 if u < -0.55 else 2 if u < 0.45 else 1
        if rand(menge, x, y):
            stufe = 0
        farbe = JUTE[stufe] + (255,)
        if stufe and (x % 4 == 0 and y % 4 < 2 or x % 4 == 2 and y % 4 > 1):  # grobes Gewebe
            farbe = dunkler(farbe, 0.92)
        im.putpixel((x, y), farbe)
    d = ImageDraw.Draw(im)
    for falte in (((15, 34), (13, 41), (13, 45)), ((41, 34), (43, 40), (43, 47)), ((9, 60), (14, 57), (17, 57)), ((47, 60), (42, 58), (40, 58))):
        d.line(falte, fill=dunkler(JUTE[1], 0.86))
    d.rectangle((19, 41, 36, 52), fill=F["f"], outline=GRUEN[0])  # Etikett mit Grasbüschel
    for x, y in ((22, 46), (25, 44), (28, 43), (31, 44), (34, 46)):
        d.line((28, 50, x, y), fill=GRUEN[0] if x in (22, 28, 34) else GRUEN[1])
    return im


def heusack():
    """Offener Jutesack: Heu quillt oben über den Rand und liegt unten daneben."""
    im = neu(56, 64)
    im.alpha_composite(haufen(54, 38, 11, 6, 21, (3, 4, 5, 6), 2.0, 5), (1, 0))
    im.alpha_composite(jutesack())
    rand_unten = (31, 32, 33, 33, 32, 31, 31, 32, 33, 34, 34, 33, 32, 32, 33, 33, 32, 31)
    umschlag = {(x, y) for x in range(7, 49) for y in range(27 + (x in (7, 48)), rand_unten[(x // 2) % 18] + 1 - (x in (7, 48)))}
    for x, y in umschlag:  # weicher, umgeschlagener Rand
        stufe = 0 if rand(umschlag, x, y) else 4 if y == 28 and x < 38 else 3 if x < 38 else 2
        im.putpixel((x, y), JUTE[stufe] + (255,))
    d = ImageDraw.Draw(im)
    for x, y, dx, lang in ((9, 25, -3, 9), (13, 25, -1, 13), (15, 26, 1, 7), (23, 25, -1, 10), (30, 26, 1, 8), (38, 25, 1, 13), (41, 25, 2, 8), (46, 25, 3, 10)):
        d.line((x + 1, y, x + dx + 1, y + lang), fill=UMRISS)  # Halme hängen über den Rand
        d.line((x, y, x + dx, y + lang), fill=GELB[2 + (x % 2)])
    im.alpha_composite(haufen(24, 12, 5, 4, 11, (2, 3, 4), 1.7, 3, 0.2), (32, 52))
    im.alpha_composite(haufen(18, 9, 8, 3, 9, (2, 3), 1.7, 2, 0.2), (0, 55))
    for x, y, farben in ((17, 13, WEISS), (36, 17, WEISS), (27, 8, ROSA), (44, 58, WEISS)):
        bluete(im, x, y, farben)
    return im
