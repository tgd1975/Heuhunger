"""Futter in allen Bissstufen. Kleine Stücke kommen aus muster/futter.txt, große werden gerechnet."""
from PIL import ImageDraw
from figuren import h as rausch
from stift import FARBEN as F, HEU_ALT, HEU_GEMISCHT, dunkler, heuhaufen, koerper, lade_muster, neu, rand


def kohlrabi():
    im = neu(14, 23)
    d = ImageDraw.Draw(im)
    for x1, y1, x2, y2 in ((7, 11, 7, 4), (5, 11, 3, 6), (9, 11, 11, 6)):  # Stiele
        d.line((x1, y1, x2, y2), fill=F["b"], width=2)
        d.line((x1, y1, x2, y2), fill=F["d"])
    for x, y, b, h in ((0, 2, 6, 6), (8, 2, 6, 6), (4, 0, 6, 7)):  # Blätter
        koerper(im, x, y, b, h, [F[c][:3] for c in "abcde"], 1.8)
    d.line((7, 2, 7, 5), fill=F["e"])
    koerper(im, 0, 9, 14, 14, [(70, 104, 56), (142, 178, 100), (182, 212, 136), (214, 234, 172), (242, 250, 216)], 2.2)
    d.line((3, 13, 5, 12), fill=(142, 178, 100))
    d.line((8, 12, 10, 13), fill=(142, 178, 100))
    d.line((5, 18, 9, 18), fill=(142, 178, 100))
    return im


def zucchini(b, angebissen):
    im = neu(b, 8)
    rampe = [(24, 58, 38), (38, 92, 50), (58, 122, 60), (96, 160, 78), (150, 200, 112)]
    koerper(im, 0, 0, b, 8, rampe, 5 if b > 30 else 3.4)
    for x in range(4, b - 3):  # helle Sprenkel und Längsstreifen
        for y in (2, 5):
            if im.getpixel((x, y))[3] and rausch(x // 3, y, 2) > 0.35:
                im.putpixel((x, y), (134, 188, 96, 255) if y == 2 else (84, 146, 72, 255))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 2, 2, 5), fill=F["b"])  # Stielansatz
    d.line((0, 2, 0, 5), fill=F["a"])
    d.line((1, 2, 2, 2), fill=F["d"])
    if angebissen:
        d.rectangle((b - 5, 0, b - 1, 7), fill=(0, 0, 0, 0))
        for y, von in enumerate((6, 5, 4, 5, 4, 5, 5, 6)):  # Bissfläche mit Kernen
            d.line((b - von - 1, y, b - 2 if 0 < y < 7 else b - 3, y), fill=F["f"])
            d.point((b - 1 if 0 < y < 7 else b - 3, y), fill=F["b"])
        d.point([(b - 4, 2), (b - 5, 4), (b - 4, 5)], fill=F["F"])
    return im


def paprika():
    im = neu(16, 18)
    rampe = [(110, 20, 32), (166, 34, 42), (206, 52, 50), (236, 92, 74), (255, 186, 160)]
    koerper(im, 8, 4, 8, 13, rampe, 2.6)
    koerper(im, 0, 4, 8, 13, rampe, 2.6)
    koerper(im, 4, 4, 8, 14, rampe, 2.6)
    d = ImageDraw.Draw(im)
    d.rectangle((5, 4, 10, 5), fill=F["b"])
    d.line((4, 5, 11, 5), fill=F["a"])
    d.line((6, 4, 9, 4), fill=F["d"])
    d.rectangle((7, 1, 8, 3), fill=F["c"])
    d.line((8, 0, 10, 0), fill=F["a"])
    d.line((8, 1, 10, 1), fill=F["b"])
    d.line((9, 2, 9, 3), fill=F["a"])
    return im


def paprika_boot():
    """Halbe Schote, hohle Seite oben: Rand hell, innen Kerne."""
    im = neu(34, 8)
    d = ImageDraw.Draw(im)
    links = [0, 0, 1, 1, 2, 3, 5, 8]
    for y, x in enumerate(links):
        d.line((x, y, 33 - x, y), fill=(206, 52, 50))
        d.line((x + 2, y, x + 8, y), fill=(232, 84, 70))
        d.line((26 - x, y, 33 - x, y), fill=(166, 34, 42))
        d.point([(x, y), (33 - x, y)], fill=(110, 20, 32))
    d.line((8, 7, 25, 7), fill=(110, 20, 32))
    d.line((3, 0, 30, 0), fill=(150, 36, 44))
    d.line((2, 1, 31, 1), fill=(255, 186, 160))
    d.line((4, 2, 29, 2), fill=(166, 34, 42))
    for x in (7, 11, 12, 18, 22, 23):
        d.point((x, 0), fill=(250, 232, 180))
    d.rectangle((0, 0, 1, 2), fill=F["b"])
    d.line((0, 0, 0, 2), fill=F["a"])
    return im


SCHALE = [(92, 36, 40), (142, 66, 62), (178, 92, 78), (206, 124, 100), (234, 168, 138)]


def suesskartoffel():
    im = neu(30, 16)
    menge = {}
    for x in range(30):  # bauchig, zur rechten Spitze hin schmäler
        u = (x + 0.5) / 30
        halb = 8 * min(1, (u / 0.16) ** 0.5, ((1 - u) / 0.42) ** 0.62)
        mitte = 8 + 1.2 * max(0, u - 0.6)
        for y in range(16):
            if abs(y + 0.5 - mitte) <= halb:
                menge[x, y] = -(y + 0.5 - mitte) / max(halb, 1) * 0.85 - (u - 0.5) * 0.4
    for (x, y), licht in menge.items():
        stufe = 0 if rand(menge, x, y) else 1 if licht < -0.38 else 2 if licht < 0.28 else 3 if licht < 0.66 else 4
        im.putpixel((x, y), SCHALE[stufe] + (255,))
    d = ImageDraw.Draw(im)
    for x, y, l in ((6, 5, 2), (14, 4, 3), (10, 9, 3), (19, 8, 2), (16, 12, 2), (4, 10, 1), (23, 9, 1)):
        d.line((x, y, x + l, y), fill=SCHALE[0])
    return im


def fenchel():
    im = neu(14, 25)
    d = ImageDraw.Draw(im)
    for x1, y1, x2, y2 in ((4, 13, 2, 6), (7, 13, 7, 4), (10, 13, 12, 7)):
        d.line((x1, y1, x2, y2), fill=F["b"], width=2)
        d.line((x1, y1, x2, y2), fill=F["e"])
    for x, y in ((2, 5), (7, 3), (11, 6)):  # fedriges Grün
        for a, b in ((0, 0), (-1, -1), (1, -1), (0, -2), (-2, 0), (2, 0), (-1, 1), (1, 1), (0, -3), (-2, -2), (2, -2), (0, 2)):
            if 0 <= x + a < 14 and 0 <= y + b:
                im.putpixel((x + a, y + b), F["b"] if (a + b) % 2 else F["c"])
        im.putpixel((x, y - 1), F["d"])
    rampe = [(88, 118, 78), (178, 200, 150), (222, 234, 204), (244, 250, 236), (255, 255, 255)]
    koerper(im, 0, 11, 14, 14, rampe, 2.3)
    for x1, y1, x2, y2 in ((4, 13, 2, 18), (2, 18, 4, 22), (9, 13, 11, 18), (11, 18, 9, 22), (7, 14, 6, 21)):
        d.line((x1, y1, x2, y2), fill=(162, 190, 134))
    d.line((5, 24, 8, 24), fill=(120, 100, 70))
    return im


def altheu(b, h, seed):
    """Altes Heu: gelbbraun, platt, mit grauem Staub."""
    im = heuhaufen(b, h, HEU_ALT, seed)
    for x, y in ((3, h // 2 + 1), (b - 4, h // 2 + 2), (b // 2, h // 2), (6, h - 3)):
        im.putpixel((x, y), (206, 200, 190, 255))
    return im


def heupfropf(stufe):
    """Fest gestopftes Heu, das einen Gang verschließt. Seitlich glatt, oben je nach Stufe angefressen."""
    im = neu(16, 16)
    farben = HEU_GEMISCHT
    for y in range(16):
        for x in range(16):
            halm = (x * 2 + y * (3 if (x // 5) % 2 else -3)) // 4
            im.putpixel((x, y), farben[int(rausch(halm, x // 5, 31) * 5)] + (255,))
    d = ImageDraw.Draw(im)
    for x1, y1, x2, y2, i in ((1, 3, 7, 1, 2), (9, 2, 14, 5, 2), (2, 9, 8, 6, 3), (8, 11, 14, 9, 2), (1, 13, 6, 14, 2), (10, 14, 14, 13, 3), (6, 4, 10, 8, 0)):
        d.line((x1, y1, x2, y2), fill=farben[i])
        d.line((x1, y1 + 1, x2, y2 + 1), fill=dunkler(farben[0], 0.66))
    d.rectangle((0, 0, 15, 15), outline=dunkler(farben[0], 0.5))
    if stufe:
        hoehe = (0, 15, 10)[stufe]
        im = im.crop((0, 16 - hoehe, 16, 16))
        d = ImageDraw.Draw(im)
        kerben = [2, 1, 0, 0, 1, 2, 3, 3, 2, 1, 0, 1, 2, 2, 1, 2]
        for x, k in enumerate(kerben):
            if stufe == 1 and k:  # tief angenagt
                k = 2 * k + 1
            if k:
                d.line((x, 0, x, k - 1), fill=(0, 0, 0, 0))
            d.point((x, k), fill=dunkler(farben[0], 0.5))
            d.point((x, k + 1), fill=farben[2])
    return im


def futter():
    return {
        **lade_muster("futter"),
        "kohlrabi_0": kohlrabi(),
        "zucchini_0": zucchini(66, False), "zucchini_1": zucchini(30, True),
        "paprika_0": paprika(), "paprika_1": paprika_boot(),
        "suesskartoffel_0": suesskartoffel(),
        "fenchel_0": fenchel(),
        "altheu_0": altheu(14, 12, 4), "altheu_1": altheu(12, 7, 9),
        "heupfropf_0": heupfropf(0), "heupfropf_1": heupfropf(1), "heupfropf_2": heupfropf(2),
    }
