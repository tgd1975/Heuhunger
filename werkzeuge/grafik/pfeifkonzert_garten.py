"""Der Garten am Abend, 480 x 150: Der Schnee hängt in der Luft, rechts steht das Haus."""
import math
import random
from PIL import ImageDraw
from figuren import h as rausch
from pfeifkonzert_kraehen import ALLE as KRAEHEN, kraehe
from pfeifkonzert_leute import bilch_zustaende
from pfeifkonzert_mittel import (Fell, TINTE, WARM, beleuchte, flocke, flocken, klangstab, liegender_stab, neu, note, verlauf,
                                 zustaende)

NAME = "garten"
B, H = 480, 150
LICHT = dict(umgebung=(0.8, 0.8, 0.98), lampen=[(411, 100, 80, WARM, 0.55)])
LICHT_JE = {}
OHNE_LICHT = {"schnee", "eiszapfen"}

SCHNEE = ((236, 244, 255), (186, 204, 240))
SPATZ = ((104, 66, 46), (156, 104, 68), (192, 138, 92), (222, 176, 126))
# wo die Flocken-Stufen stehen: die Füße sind auf dem Wegpunkt, die Flocke gleich darunter
STUFEN = ((208, 135), (229, 124), (250, 114), (271, 103), (292, 93), (313, 82), (334, 72), (356, 62))
# Ecke links oben des Bilds "flocken" (unten mittig auf 280/148)
F_X, F_Y = 180, 48


def _boden():
    im = neu(B, H)
    im.alpha_composite(verlauf(B, 130, (28, 34, 82), (112, 110, 168)))
    d = ImageDraw.Draw(im)
    d.ellipse((170, 14, 188, 32), fill=(250, 244, 214))
    d.ellipse((176, 11, 193, 28), fill=(38, 44, 94))
    for x, h in ((-6, 34), (30, 44), (128, 40), (164, 30), (262, 38), (318, 46)):  # Nachbarhäuser
        f = (52, 52, 100)
        d.rectangle((x, 122 - h, x + 34, 130), fill=f)
        d.polygon([(x - 4, 122 - h), (x + 17, 106 - h), (x + 38, 122 - h)], fill=(176, 188, 228), outline=(112, 120, 178))
        d.rectangle((x + 12, 130 - h, x + 20, 138 - h), fill=(255, 214, 120))
        d.line((x + 16, 130 - h, x + 16, 138 - h), fill=f)
    im.alpha_composite(verlauf(B, 30, (196, 212, 244), (168, 188, 232)), (0, 122))
    d.rectangle((0, 146, B, H), fill=(150, 172, 222))
    for x in range(0, 360, 12):  # Zaun
        d.rectangle((x + 3, 108, x + 8, 128), fill=(132, 128, 170), outline=(88, 84, 134))
        d.rectangle((x + 3, 105, x + 8, 108), fill=(236, 244, 255))
    return im


def _haus(im):
    d = ImageDraw.Draw(im)
    d.rectangle((376, 62, B, 150), fill=(196, 160, 138), outline=(120, 88, 92))
    d.rectangle((394, 82, 424, 112), fill=(255, 220, 128), outline=(120, 88, 92))
    d.rectangle((390, 112, 428, 116), fill=(236, 244, 255))
    d.line((409, 82, 409, 112), fill=(120, 88, 92))
    d.line((394, 97, 424, 97), fill=(120, 88, 92))
    d.polygon([(362, 62), (394, 0), (B, 0), (B, 62)], fill=(122, 62, 66), outline=(70, 36, 48))
    for r in range(6):
        for x in range(362, B, 9):
            y = 6 + r * 10
            if x > 394 - y * 0.52 + 3:
                d.arc((x, y - 4, x + 9, y + 4), 0, 180, fill=(92, 46, 56))
    d.polygon([(362, 61), (394, -1), (B, -1), (B, 6), (418, 7), (402, 10), (394, 22), (384, 36), (378, 52), (372, 61)], fill=(230, 240, 255))
    d.rectangle((358, 60, B, 65), fill=(150, 156, 176), outline=(84, 88, 116))
    d.line((359, 61, B, 61), fill=(236, 244, 255))


def kulissen():
    im = _boden()
    _haus(im)
    im = beleuchte(im, **LICHT)
    d = ImageDraw.Draw(im)
    for i, x in enumerate(range(362, 478, 7)):  # Eiszapfen an der Rinne, mit Platz für den großen
        lang = 4 + int(rausch(i, 1, 3) * 7)
        if abs(x - 370) > 9:
            d.polygon([(x, 66), (x + 3, 66), (x + 1, 66 + lang)], fill=(190, 220, 248), outline=(112, 150, 206))
    return {"garten": im}


def _schnee(im, d, name):
    """480 x 120: jede Flocke hat ihren Platz, beim zweiten Bild glitzern ein paar."""
    flocken(im, (4, 4, 356, 116), 100, 22)
    r = random.Random(5 if name == "steht1" else 9)
    for _ in range(14):
        x, y = r.randrange(8, 352), r.randrange(6, 112)
        d.point([(x, y), (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], fill=(255, 246, 190))


def _stern(d, x, y):
    """Hart: sechs Arme mit Zweigerln, dicker Rand, obenauf ein flaches Stück zum Stehen."""
    f, r = (244, 250, 255), (96, 130, 204)
    for farbe, dick in ((r, 3), (f, 1)):
        for w in range(0, 180, 60):
            c, s = math.cos(math.radians(w)), math.sin(math.radians(w))
            d.line((x - 8 * c, y - 6 * s, x + 8 * c, y + 6 * s), fill=farbe, width=dick)
            for e in (-1, 1):
                for v in (-60, 60):
                    zc, zs = math.cos(math.radians(w + v)), math.sin(math.radians(w + v))
                    ax, ay = x + e * 5 * c, y + e * 4 * s
                    d.line((ax, ay, ax + e * 3 * zc, ay + e * 3 * zs), fill=farbe, width=dick)
    d.rectangle((x - 1, y - 1, x + 1, y + 1), fill=(255, 255, 255))
    d.point([(x - 9, y - 5), (x + 9, y - 4)], fill=(255, 246, 190))


def _wuschel(d, x, y):
    """Weich: ein rundes Flankerl ohne Kanten, unten fransig."""
    f, r = (222, 232, 250), (150, 174, 224)
    for dx, dy, gr in ((-4, 0, 3), (4, 0, 3), (0, -1, 4), (-1, 2, 3), (2, 1, 3)):
        d.ellipse((x + dx - gr, y + dy - gr + 1, x + dx + gr, y + dy + gr - 1), fill=f)
    d.point([(x - 6, y + 3), (x - 2, y + 6), (x + 3, y + 5), (x + 7, y + 2), (x - 8, y - 1), (x + 8, y - 2)], fill=r)
    for a, b in ((-4, -2), (4, -2), (-4, 2), (4, 2), (0, -3), (0, 3)):  # drinnen noch die Flocke, ganz zerzaust
        d.line((x, y, x + a, y + b), fill=r)
    d.point([(x, y), (x - 1, y - 2), (x + 3, y - 1)], fill=(255, 255, 255))


def _eine_flocke(d, x, y, art):
    if art == "hart":
        _stern(d, x, y)
    elif art == "weich":
        _wuschel(d, x, y)
    else:
        flocke(d, x, y, 2)


def _flocken(im, d, name):
    for x, y in STUFEN:
        _eine_flocke(d, x - F_X, y + 4 - F_Y, name)


def _flocke(im, d, name):
    _eine_flocke(d, 11, 9, name)


def _eiszapfen(im, d, name):
    """20 x 36, oben bei y 1 an der Rinne. mit: das H steckt drin."""
    umriss = (96, 138, 200)
    if name == "mit":
        d.polygon([(3, 1), (17, 1), (15, 23), (10, 35), (5, 21)], fill=(176, 212, 246), outline=umriss)
        im.alpha_composite(klangstab("H", 19), (7, 3))
        eis = neu(20, 36)
        ImageDraw.Draw(eis).polygon([(4, 2), (16, 2), (14, 23), (10, 33), (6, 21)], fill=(190, 224, 255, 76))
        im.alpha_composite(eis)
        d = ImageDraw.Draw(im)
        d.line((5, 3, 7, 19), fill=(240, 250, 255))
        d.line((14, 5, 13, 13), fill=(226, 242, 255))
    elif name == "gatsch":  # ein angeschmolzener Stumpen, von dem es patzt
        d.polygon([(3, 1), (17, 1), (15, 8), (12, 6), (11, 14), (9, 9), (6, 11), (4, 6)], fill=(200, 224, 246), outline=umriss)
        for x, y, gr in ((10, 18, 2), (7, 25, 2), (12, 31, 3)):
            d.ellipse((x - gr, y - gr, x + gr, y + gr), fill=(168, 196, 232), outline=umriss)
            d.point((x - 1, y - 1), fill=(255, 255, 255))
    else:
        for x, lang in ((3, 6), (8, 10), (13, 5)):
            d.polygon([(x, 1), (x + 3, 1), (x + 1, 1 + lang)], fill=(190, 220, 248), outline=umriss)


def _vogelhaus(im, d, name):
    """112 x 104, unten mittig auf 120/146. Die Oberkante des Bretts liegt bei y 64."""
    x, y = 56, 64
    d.rectangle((x - 4, y + 5, x + 4, 103), fill=(128, 86, 62), outline=(74, 46, 42))
    d.line((x - 3, y + 6, x - 3, 102), fill=(172, 122, 84))
    for a in (x - 40, x + 36):
        d.rectangle((a, y - 34, a + 4, y), fill=(146, 98, 66), outline=(74, 46, 42))
    d.rectangle((x - 50, y, x + 50, y + 5), fill=(166, 114, 74), outline=(74, 46, 42))
    d.line((x - 49, y + 1, x + 49, y + 1), fill=(214, 160, 108))
    d.polygon([(x - 55, y - 32), (x, y - 56), (x + 55, y - 32)], fill=(150, 74, 62), outline=(78, 38, 44))
    d.polygon([(x - 53, y - 35), (x - 38, y - 45), (x, y - 62), (x + 38, y - 45), (x + 53, y - 35), (x + 35, y - 38), (x + 10, y - 48),
               (x - 8, y - 47), (x - 30, y - 38)], fill=SCHNEE[0], outline=(160, 182, 220))


def _koerndln(im, d, name):
    if name == "weg":
        return
    r = random.Random(4)
    for _ in range(34):
        x, y = 32 + r.randrange(-31, 32), r.randrange(4, 6)
        d.point((x, y), fill=r.choice(((224, 184, 110), (160, 110, 70), (246, 226, 170))))
    for x, y in ((25, 3), (31, 2), (37, 3), (30, 3), (32, 3)):
        d.rectangle((x, y, x + 1, y + 1), fill=r.choice(((246, 226, 170), (224, 184, 110))))


def spatz_bild(art, i=0):
    """Aufgeplusterter Spatz, schaut nach links, 18 x 17. art: sitzt, lacht, summt, kassiert."""
    im = neu(18, 17)
    d = ImageDraw.Draw(im)
    for x in (8, 11):
        d.line((x, 14, x, 16), fill=(150, 96, 70))
    d.polygon([(13, 9), (17, 6), (17, 9), (14, 12)], fill=SPATZ[0])
    f = Fell(18, 17)
    f.ei(9.5, 9.5, 5.6, 5.2, ((168, 150, 138), (206, 190, 174), (226, 214, 200), (240, 232, 220)))
    f.ei(11, 8.5, 4.4, 4, SPATZ, 0.5).ei(6.6, 5.4, 4, 4, SPATZ)
    im.alpha_composite(f.fertig(0.5))
    d = ImageDraw.Draw(im)
    d.rectangle((4, 6, 7, 7), fill=(240, 232, 220))
    d.rectangle((4, 8, 5, 9), fill=(44, 36, 44))
    d.point((5, 5), fill=TINTE)
    if art == "lacht":
        d.line((4, 5, 6, 5), fill=TINTE)
        d.polygon([(3, 5), (0, 4), (3, 6)], fill=(236, 176, 80))
        d.line((3, 7, 1, 8), fill=(236, 176, 80))
    elif art == "summt":
        d.polygon([(3, 4), (0, 4), (3, 6)], fill=(96, 78, 70))
        d.line((3, 8, 1, 8), fill=(96, 78, 70))
    else:
        d.polygon([(3, 5), (0, 6), (3, 7)], fill=(96, 78, 70))
    return im


def _spatzen(im, d, name):
    """64 x 30: vier Spatzen in der Kälte."""
    for i, x in enumerate((0, 15, 31, 46)):
        y = 12 + (i % 2)
        art = name
        if name == "hupft":
            art = "sitzt"
            hoch = 8 if i % 2 == 0 else 3
            y -= hoch
            for dx in (6, 12):
                d.line((x + dx, 26, x + dx - 1, 28), fill=(108, 124, 188))
        if name == "kassiert" and i:
            art = "sitzt"
        a = spatz_bild(art)
        im.alpha_composite(a, (x, y))
        d = ImageDraw.Draw(im)
        if name == "sitzt":  # verfroren: Schnee am Kopf
            d.line((x + 5, y + 1, x + 8, y + 1), fill=SCHNEE[0])
        if name == "kassiert" and i == 0:  # der Kassier hat eine Kappe und hält den Flügel auf
            d.rectangle((x + 3, y, x + 10, y + 2), fill=(52, 66, 124), outline=(30, 36, 74))
            d.line((x + 1, y + 2, x + 4, y + 2), fill=(30, 36, 74))
            d.point((x + 6, y + 1), fill=(244, 196, 84))
            d.polygon([(x + 9, y + 11), (x + 2, y + 12), (x + 4, y + 14), (x + 11, y + 13)], fill=SPATZ[1], outline=SPATZ[0])
            d.rectangle((x + 2, y + 10, x + 4, y + 11), fill=(246, 226, 170))


def _spatzen_glut(im, d, name):
    if name == "summt":
        note(im, 2, 10)
        note(im, 34, 8)
    elif name == "lacht":
        for x, y in ((3, 6), (33, 7), (52, 5)):
            for dx in (0, 3, 6):
                d.line((x + dx, y + (dx % 2), x + dx + 1, y - 2 + (dx % 2)), fill=(255, 246, 214))


def _einzelspatz(im, d, name):
    """22 x 24."""
    hoch = 4 if name == "hupft" else 0
    im.alpha_composite(spatz_bild("sitzt" if name == "hupft" else name), (2, 7 - hoch))
    d = ImageDraw.Draw(im)
    if name == "hupft":
        for x in (8, 14):
            d.line((x, 21, x - 1, 23), fill=(108, 124, 188))
    elif name == "kassiert":
        d.rectangle((5, 7, 12, 9), fill=(52, 66, 124), outline=(30, 36, 74))
        d.line((3, 9, 6, 9), fill=(30, 36, 74))


def _einzelspatz_glut(im, d, name):
    if name == "summt":
        note(im, 12, 6)
    elif name == "lacht":
        for dx in (0, 3, 6):
            d.line((3 + dx, 5 + dx % 2, 4 + dx, 3 + dx % 2), fill=(255, 246, 214))


def _luke(im, d, name):
    """34 x 34, die Dachluke."""
    d.rectangle((3, 2, 31, 29), fill=(44, 34, 60), outline=(70, 36, 48))
    d.rectangle((1, 29, 33, 33), fill=SCHNEE[0])
    if name == "bilch":  # jemand mit Schlafhaube schaut heraus
        bild = bilch_zustaende()["wach"]
        kasten = bild.getbbox()
        kopf = bild.crop((kasten[0], kasten[1], kasten[2], kasten[1] + 27))
        if kopf.width > 28:
            links = (kopf.width - 28) // 2
            kopf = kopf.crop((links, 0, links + 28, 27))
        im.alpha_composite(kopf, (17 - kopf.width // 2, 3))
    else:
        d.line((17, 3, 17, 28), fill=(70, 36, 48))


def _spalt_haus(im, d, name):
    """30 x 34: das Schlupfloch ins Haus, unten an der Mauer."""
    d.polygon([(3, 33), (3, 14), (8, 6), (15, 3), (22, 7), (26, 15), (27, 33)], fill=(150, 112, 102), outline=(96, 66, 72))
    d.polygon([(6, 33), (6, 16), (10, 10), (15, 7), (20, 10), (23, 17), (24, 33)], fill=(58, 38, 46))
    d.ellipse((0, 30, 12, 36), fill=SCHNEE[0])
    d.ellipse((20, 31, 32, 37), fill=SCHNEE[0])


def _spalt_glut(im, d, name):
    d.polygon([(9, 33), (9, 19), (13, 14), (17, 15), (20, 20), (20, 33)], fill=(226, 156, 84))
    d.polygon([(12, 33), (12, 22), (16, 20), (17, 33)], fill=(255, 214, 128))


def _fussspuren(im, d, name):
    """116 x 8: kleine Pfoten im Schnee, hin zum Haus."""
    for i in range(9):
        x, y = 2 + i * 13, 1 + (i % 2) * 4
        d.rectangle((x, y, x + 2, y + 1), fill=(120, 142, 200))
        d.point([(x + 4, y - 1), (x + 4, y + 2), (x + 5, y)], fill=(120, 142, 200))


def dinge():
    return {
        "schnee": zustaende(B, 120, _schnee, ("steht1", "steht2")),
        "luke-garten": zustaende(34, 34, _luke, ("leer", "bilch")),
        "spalt-haus": zustaende(30, 34, _spalt_haus, ("offen",), _spalt_glut),
        "fussspuren": zustaende(116, 8, _fussspuren, ("da",)),
        "eiszapfen": zustaende(20, 36, _eiszapfen, ("mit", "gatsch", "leer")),
        "flocken": zustaende(200, 100, _flocken, ("weich", "hart", "klein")),
        "flocke": zustaende(22, 18, _flocke, ("weich", "hart", "klein")),
        "vogelhaus": zustaende(112, 104, _vogelhaus, ("da",)),
        "koerndln": zustaende(64, 6, _koerndln, ("da", "weg")),
        "kraehe": {a: kraehe(a) for a in KRAEHEN},
        "spatzen": zustaende(64, 30, _spatzen, ("sitzt", "hupft", "lacht", "summt", "kassiert"), _spatzen_glut),
        "spatz": zustaende(22, 24, _einzelspatz, ("sitzt", "hupft", "lacht", "summt", "kassiert"), _einzelspatz_glut),
        "stab": {**{t: liegender_stab(t) for t in ("g", "h")}},
    }
