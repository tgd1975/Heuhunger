"""Die Küche um 17:55. Kulisse 480 x 150, alles Bewegliche und alles, worauf man pfeift, als eigenes Ding."""
import math
from PIL import ImageDraw
from figuren import h as rausch
from pfeifkonzert_mittel import (HOLZ, HOLZ_HELL, HOLZ_TIEF, KALT, TINTE, WARM, beleuchte, flocken, funkel, misch,
                                 neu, note, schreibe, verlauf, zustaende)
import pfeifkonzert_oma as oma

NAME = "kueche"
B, H = 480, 150
RAUM = [(128, 56, 150, WARM, 0.75), (262, 30, 170, (1, 0.86, 0.7), 0.4)]
UMGEBUNG = (0.5, 0.46, 0.62)
LICHT = dict(umgebung=UMGEBUNG, lampen=[*RAUM, (420, 96, 92, KALT, 0.9, 1.2)])
# Der Kühlschrank leuchtet sich nicht selbst an
LICHT_JE = {"kuehlschrank": dict(umgebung=UMGEBUNG, lampen=RAUM)}
OHNE_LICHT = {"lampenschein"}

SCHRANK, SCHRANK_TIEF = (240, 236, 226), (178, 168, 160)


def kulissen():
    im = neu(B, H, (232, 212, 172, 255))
    d = ImageDraw.Draw(im)
    for y in range(40, 65, 9):  # Fliesen
        for x in range(0, B, 9):
            d.rectangle((x, y, x + 7, y + 7), fill=(214, 224, 214) if (x // 9 + y // 9) % 2 else (198, 212, 206))
    for x0, anzahl, breit in ((40, 3, 52), (352, 1, 54)):  # Hängekästchen
        for i in range(anzahl):
            x = x0 + i * breit
            d.rectangle((x, 0, x + breit - 1, 33), fill=SCHRANK, outline=SCHRANK_TIEF)
            d.rectangle((x + 5, 4, x + breit - 6, 28), outline=(210, 202, 192))
            d.line((x + breit // 2 - 4, 30, x + breit // 2 + 4, 30), fill=(150, 142, 138))
    # Unterkästen und Arbeitsplatte
    d.rectangle((32, 70, 414, 128), fill=SCHRANK, outline=SCHRANK_TIEF)
    for x in range(34, 412, 46):
        d.rectangle((x, 72, x + 43, 126), outline=SCHRANK_TIEF)
        d.rectangle((x + 5, 80, x + 38, 120), outline=(208, 200, 192))
        d.line((x + 17, 76, x + 27, 76), fill=(140, 132, 130))
    d.rectangle((32, 64, 414, 70), fill=(196, 150, 104), outline=(140, 98, 68))
    d.line((33, 65, 413, 65), fill=(228, 186, 138))
    # Abwasch in der Platte
    d.rectangle((250, 63, 296, 67), fill=(186, 192, 204), outline=(118, 124, 142))
    d.line((253, 66, 293, 66), fill=(140, 146, 164))
    # ein Geschirrtuch am Haken
    d.rectangle((258, 76, 272, 98), fill=(196, 92, 86), outline=(128, 48, 54))
    for y in (80, 87, 94):
        d.line((259, y, 271, y), fill=(240, 224, 214))
    # Boden
    d.rectangle((0, 127, B, 130), fill=(120, 96, 88))
    for r, (y, hoch) in enumerate(((131, 4), (136, 6), (143, 8))):
        breit = 26 + r * 4
        for i, x in enumerate(range(-20 - r * 9, B, breit)):
            d.rectangle((x, y, x + breit, y + hoch), fill=(178, 154, 134) if (i + r) % 2 else (206, 184, 160))
    return {"kueche": beleuchte(im, **LICHT)}


def _adventkranz(im, d, name):
    x, y = 24, 33
    for i, k in enumerate((-15, -6, 5, 14)):
        hoch = (9, 11, 15, 15)[i]
        d.rectangle((x + k - 2, y - 7 - hoch, x + k + 2, y - 6), fill=(196, 52, 56), outline=(120, 28, 44))
        d.line((x + k - 1, y - 6 - hoch, x + k - 1, y - 8), fill=(236, 110, 96))
        d.point((x + k, y - 8 - hoch), fill=TINTE)
        brennt = i < {"brennt": 2, "drei": 3, "aus": 0}[name]
        fx, fy = x + k, y - 9 - hoch
        if brennt:
            continue
        elif name == "aus" and i < 2:  # der Rauch steht
            d.line([(fx, fy), (fx + 2, fy - 3), (fx - 1, fy - 6), (fx + 1, fy - 9)], fill=(206, 200, 212))
    for i in range(130):
        a = rausch(i, 1, 8) * 42 - 21
        b = rausch(i, 2, 8) * 8
        f = ((40, 84, 56), (58, 112, 70), (84, 144, 84))[int(rausch(i, 3, 8) * 3)]
        d.line((x + a, y - b, x + a + rausch(i, 4, 8) * 5 - 2, y - b - 2), fill=f)
    for k in (-18, -9, 1, 9, 18):
        d.ellipse((x + k - 1, y - 5, x + k + 1, y - 3), fill=(222, 66, 58))


def _flammen(im, d, name):
    for i, k in enumerate((-15, -6, 5, 14)):
        if i >= {"brennt": 2, "drei": 3, "aus": 0}[name]:
            continue
        fx, fy = 24 + k, 24 - (9, 11, 15, 15)[i]
        d.polygon([(fx, fy - 7), (fx + 2, fy - 2), (fx, fy), (fx - 2, fy - 2)], fill=(255, 190, 70))
        d.line((fx, fy - 4, fx, fy - 1), fill=(255, 246, 200))


def _papier(im, d, name):
    blau, rand = (70, 84, 176), (36, 40, 98)
    # liegt auf dem Tisch und hängt über die Kante
    form = [(0, 1), (39, 1), (39, 18), (32, 15), (28, 23), (20, 17), (14, 29), (0, 29)]
    if name == "eckig":  # die Ecke unten links ist abgerissen
        form = [(0, 1), (39, 1), (39, 18), (32, 15), (28, 23), (20, 17), (17, 21), (15, 13), (8, 16), (6, 9), (0, 11)]
    d.polygon(form, fill=blau, outline=rand)
    d.line((1, 4, 38, 4), fill=(126, 146, 226))
    sterne = ((5, 8), (16, 9), (28, 8), (35, 12), (25, 16)) + (((7, 21), (12, 24)) if name == "ganz" else ())
    for x, y in sterne:
        funkel(d, x, y, (255, 220, 100))


def _nuesse(im, d, name):
    for x in (1, 11) if name == "zwei" else (6,):
        d.ellipse((x, 1, x + 7, 8), fill=(184, 128, 76), outline=(92, 56, 36))
        d.line((x + 3, 2, x + 3, 7), fill=(122, 80, 48))
        d.point((x + 2, 3), fill=(226, 178, 120))


def _tisch(im, d, name):
    d.rectangle((0, 0, 99, 7), fill=(176, 112, 66), outline=(88, 50, 40))
    d.line((1, 1, 98, 1), fill=(236, 172, 104))
    d.line((1, 2, 98, 2), fill=(206, 140, 84))
    d.rectangle((3, 8, 96, 11), fill=(132, 80, 54), outline=(74, 42, 38))
    for x in (5, 84):
        d.polygon([(x, 12), (x + 10, 12), (x + 7, 69), (x + 3, 69)], fill=(132, 80, 54), outline=(74, 42, 38))
        d.line((x + 3, 14, x + 4, 66), fill=(178, 116, 72))


def _sessel(im, d, name):
    """Die Lehne rechts, die Oma sitzt nach links."""
    for x in (4, 30):
        d.rectangle((x, 44, x + 4, 66), fill=HOLZ_TIEF)
    d.rectangle((30, 2, 35, 42), fill=HOLZ, outline=HOLZ_TIEF)
    d.line((31, 4, 31, 40), fill=HOLZ_HELL)
    d.rounded_rectangle((27, 2, 39, 12), 3, fill=HOLZ, outline=HOLZ_TIEF)
    d.rectangle((2, 40, 36, 45), fill=HOLZ, outline=HOLZ_TIEF)
    d.line((3, 41, 35, 41), fill=HOLZ_HELL)


def _gehege(im, d, name):
    # Heu am Boden
    for i in range(150):
        x = 2 + rausch(i, 1, 6) * 62
        y = 24 + rausch(i, 2, 6) * 7
        f = ((198, 168, 92), (226, 196, 112), (168, 140, 70))[int(rausch(i, 3, 6) * 3)]
        d.line((x, y, x + rausch(i, 4, 6) * 6 - 3, y - 2), fill=f)
    # Gitter mit Holzrahmen
    for x in range(2, 66, 5):
        d.line((x, 8, x, 30), fill=(120, 128, 146))
    for y in (8, 19, 30):
        d.line((0, y, 66, y), fill=(160, 170, 188))
    d.rectangle((0, 4, 3, 31), fill=HOLZ, outline=HOLZ_TIEF)
    d.rectangle((64, 4, 67, 31), fill=HOLZ, outline=HOLZ_TIEF)


def _haeusl(im, d, name):
    d.rectangle((3, 9, 26, 23), fill=(192, 142, 86), outline=HOLZ_TIEF)
    for y in (13, 18):
        d.line((4, y, 25, y), fill=(150, 104, 62))
    d.polygon([(0, 10), (15, 0), (29, 10)], fill=(150, 74, 62), outline=(78, 38, 44))
    d.line((4, 8, 15, 2), fill=(196, 112, 92))
    d.pieslice((9, 11, 21, 27), 180, 360, fill=(52, 36, 40))
    d.rectangle((9, 19, 21, 23), fill=(52, 36, 40))


def _tuerl(im, d, name):
    if name == "zu":
        d.rectangle((1, 2, 12, 27), outline=HOLZ, width=2)
        for x in (5, 8):
            d.line((x, 3, x, 26), fill=(160, 170, 188))
        d.line((2, 14, 11, 14), fill=(160, 170, 188))
        d.rectangle((2, 12, 4, 16), fill=(214, 154, 38))  # der Riegel
    else:  # nach vorne aufgeschwungen
        d.polygon([(1, 2), (9, 5), (9, 29), (1, 27)], outline=HOLZ)
        d.line((2, 3, 8, 6), fill=HOLZ_HELL)
        d.line((4, 5, 4, 27), fill=(160, 170, 188))
        d.line((6, 6, 6, 28), fill=(160, 170, 188))
        d.line((2, 14, 8, 17), fill=(160, 170, 188))


def _tuer(im, d, name):
    """Ins Vorzimmer."""
    d.rectangle((0, 0, 27, 106), fill=(236, 226, 206), outline=(140, 120, 108))
    d.line((1, 1, 26, 1), fill=(252, 246, 232))
    if name == "offen":  # dahinter das Vorzimmer im Halbdunkel
        d.rectangle((3, 3, 24, 105), fill=(96, 72, 92))
        for x in range(6, 24, 8):
            d.rectangle((x, 3, x + 2, 74), fill=(108, 82, 102))
        d.rectangle((3, 80, 24, 105), fill=(88, 62, 66))
        d.line((3, 80, 24, 80), fill=(128, 94, 88))
        d.polygon([(3, 3), (9, 8), (9, 102), (3, 105)], fill=(150, 118, 96), outline=(92, 66, 58))  # das Türblatt
        d.point((7, 56), fill=(244, 196, 84))
    else:
        d.rectangle((3, 3, 24, 105), fill=(176, 140, 112), outline=(110, 82, 68))
        for y in (9, 56):
            d.rectangle((7, y, 20, y + 40), outline=(132, 100, 82))
            d.line((8, y + 1, 19, y + 1), fill=(212, 178, 146))
        d.ellipse((19, 54, 22, 57), fill=(244, 196, 84), outline=(112, 70, 34))


def _fenster(im, d, name):
    d.rectangle((2, 0, 59, 42), fill=(232, 224, 208), outline=(150, 136, 124))
    im.alpha_composite(verlauf(52, 36, (34, 44, 92), (74, 92, 150)), (5, 3))
    flocken(im, (7, 5, 55, 37), 26, 4)
    d = ImageDraw.Draw(im)
    d.rectangle((29, 3, 32, 38), fill=(232, 224, 208))
    d.line((29, 3, 29, 38), fill=(150, 136, 124))
    d.line((32, 3, 32, 38), fill=(150, 136, 124))
    if name == "spalt":  # der rechte Flügel steht einen Spalt herein
        d.rectangle((33, 3, 56, 38), fill=(20, 24, 52))
        im.alpha_composite(verlauf(16, 32, (34, 44, 92), (74, 92, 150)), (38, 6))
        d = ImageDraw.Draw(im)
        d.polygon([(34, 4), (53, 7), (53, 36), (34, 38)], outline=(232, 224, 208), width=2)
        d.point([(42, 12), (47, 22), (40, 29), (50, 14)], fill=(236, 244, 255))
        d.rectangle((35, 19, 36, 23), fill=(150, 156, 172))
    d.rectangle((0, 42, 61, 45), fill=(240, 232, 216), outline=(150, 136, 124))


def _wasserhahn(im, d, name):
    d.line([(17, 26), (17, 5), (4, 5), (4, 11)], fill=(120, 126, 142), width=4, joint="curve")
    d.line([(16, 25), (16, 4), (4, 4)], fill=(214, 220, 230))
    d.rectangle((13, 23, 21, 27), fill=(150, 156, 172), outline=(100, 104, 122))
    # der Griff: quer ist zu, hinauf ist offen
    if name == "zu":
        d.rectangle((19, 14, 21, 16), fill=(100, 104, 122))
        d.rectangle((17, 13, 21, 14), fill=(214, 220, 230))
        d.line((19, 15, 21, 15), fill=(214, 220, 230))
    else:
        d.rectangle((19, 7, 21, 15), fill=(214, 220, 230), outline=(100, 104, 122))


def _tropfen(im, d, name):
    blau, rand, glanz = (160, 214, 248), (74, 120, 176), (255, 255, 255)
    if name == "normal":
        d.polygon([(5, 1), (7, 6), (5, 9), (3, 6)], fill=blau, outline=rand)
        d.point((4, 5), fill=glanz)
    elif name == "dick":  # mit Bauch
        d.polygon([(5, 0), (8, 6), (2, 6)], fill=blau, outline=rand)
        d.ellipse((1, 4, 9, 11), fill=blau, outline=rand)
        d.line((3, 5, 7, 5), fill=blau)
        d.point([(3, 7), (4, 6)], fill=glanz)
    else:  # hinaufgerutscht: kurz und rund, zwei Striche darunter
        d.ellipse((3, 0, 7, 4), fill=blau, outline=rand)
        d.line((3, 7, 3, 10), fill=rand)
        d.line((7, 6, 7, 9), fill=rand)


def _lampe(im, d, name):
    an = name == "an"
    d.line((13, 0, 13, 16), fill=TINTE)
    d.polygon([(2, 26), (23, 26), (18, 16), (8, 16)], fill=(74, 158, 96), outline=(36, 76, 60))
    d.line((9, 17, 5, 24), fill=(140, 208, 150))
    if not an:
        d.ellipse((9, 23, 16, 29), fill=(128, 124, 140), outline=(76, 70, 90))


def _birne(im, d, name):
    if name == "an":
        d.ellipse((9, 23, 16, 29), fill=(255, 246, 196), outline=(230, 170, 80))
        for a, b, c, e in ((3, 28, 6, 27), (22, 28, 19, 27)):
            d.line((a, b, c, e), fill=(255, 220, 120))


def _lampenschein(im, d, name):
    """Warmer Kegel von der Lampe bis auf die Platte, halb durchsichtig."""
    if name != "an":
        return
    d.polygon([(28, 0), (41, 0), (69, 35), (0, 35)], fill=(255, 214, 120, 52))
    d.polygon([(31, 0), (38, 0), (56, 35), (13, 35)], fill=(255, 232, 150, 56))
    d.ellipse((6, 30, 63, 35), fill=(255, 236, 160, 90))


def _spueler(im, d, name):
    spaet = name.endswith("1800")
    d.rectangle((0, 0, 45, 59), fill=(214, 216, 222), outline=(132, 132, 146))
    d.line((1, 1, 44, 1), fill=(244, 246, 250))
    d.rectangle((11, 3, 34, 13), fill=(34, 26, 38))
    if name.startswith("offen"):
        d.rectangle((4, 16, 41, 46), fill=(60, 58, 76), outline=(132, 132, 146))
        for y in (26, 40):  # Körbe mit Tellern
            d.line((6, y, 39, y), fill=(176, 180, 196))
            for x in range(9, 36, 6):
                d.arc((x, y - 9, x + 7, y + 5), 180, 360, fill=(240, 244, 248), width=2)
        d.polygon([(1, 47), (44, 47), (45, 59), (0, 59)], fill=(190, 194, 206), outline=(120, 122, 140))  # die Klappe
        d.line((4, 49, 41, 49), fill=(244, 246, 250))
        for x, y, r in ((10, 22, 5), (22, 20, 6), (34, 24, 4)):  # der Dampf steht
            d.arc((x - r, y - r, x + r, y + r), 160, 380, fill=(226, 232, 244), width=2)
    else:
        d.rectangle((5, 20, 40, 52), fill=(196, 200, 210), outline=(132, 132, 146))
        d.line((9, 25, 36, 25), fill=(120, 124, 140), width=2)


def _anzeige(im, d, name):
    spaet = name.endswith("1800")
    schreibe(im, 14, 6, "18:00" if spaet else "17:55", (120, 240, 140) if spaet else (255, 96, 76))


def _spalt(im, d, name):
    """Das Licht aus dem Kühlschrank: im Spalt oder auf alle Fächer."""
    if name == "offen":
        d.rectangle((3, 40, 46, 127), fill=(255, 255, 232), outline=(132, 146, 160))
        for y in (62, 86, 108):
            d.line((4, y, 45, y), fill=(160, 190, 206), width=2)
        for x, y in ((12, 80), (22, 82), (16, 76)):  # der Salat
            d.ellipse((x - 6, y - 5, x + 6, y + 5), fill=(128, 190, 84), outline=(60, 120, 56))
            d.line((x - 2, y, x + 2, y - 2), fill=(196, 232, 130))
        for x in (28, 36):  # Karotten
            d.polygon([(x, 98), (x + 5, 98), (x + 2, 106)], fill=(244, 148, 56), outline=(140, 62, 24))
            d.line((x + 2, 98, x + 1, 93), fill=(74, 134, 58), width=2)
        d.rectangle((10, 48, 17, 61), fill=(250, 250, 250), outline=(120, 140, 170))
        d.rectangle((26, 51, 38, 61), fill=(236, 150, 140), outline=(130, 60, 60))
    if name != "spalt":
        return
    d.rectangle((0, 40, 4, 127), fill=(255, 255, 236))
    d.rectangle((0, 82, 3, 92), fill=(128, 190, 84))
    d.point([(1, 83), (2, 89)], fill=(196, 232, 130))


def _kuehlschrank(im, d, name):
    weiss, rand = (222, 230, 234), (132, 146, 160)
    d.rectangle((0, 0, 63, 129), fill=weiss, outline=rand)
    d.line((2, 2, 2, 127), fill=(246, 250, 252))
    d.line((0, 38, 63, 38), fill=(150, 164, 176))
    if name == "offen":  # ganz offen: die Tür ist nach rechts geschwungen, innen brennt Licht
        d.polygon([(47, 40), (63, 44), (63, 122), (47, 127)], fill=(204, 214, 222), outline=rand)
        d.line((50, 44, 50, 124), fill=(246, 250, 252))
    else:
        if name == "spalt":  # einen halben Finger breit offen: Licht im Spalt
            d.line((5, 40, 5, 127), fill=(160, 170, 182))
        else:  # finster: nur ein dunkler Strich
            d.rectangle((0, 40, 3, 127), fill=(70, 74, 100))
            d.line((4, 40, 4, 127), fill=(160, 170, 182))
        d.rectangle((9, 46, 13, 76), fill=(148, 160, 172), outline=(104, 116, 132))
        for x, y, f in ((28, 56, (244, 206, 110)), (44, 64, (236, 150, 140))):
            d.rectangle((x, y, x + 13, y + 11), fill=f)
            d.line((x + 2, y + 4, x + 10, y + 4), fill=misch(f, (0, 0, 0), 0.3))
            d.line((x + 2, y + 7, x + 8, y + 7), fill=misch(f, (0, 0, 0), 0.3))
    d.rectangle((9, 14, 13, 30), fill=(148, 160, 172), outline=(104, 116, 132))


def dinge():
    return {
        "tuer-vorzimmer": zustaende(28, 107, _tuer, ("offen", "zu")),
        "fenster": zustaende(62, 46, _fenster, ("zu", "spalt")),
        "sessel": zustaende(40, 68, _sessel, ("da",)),
        "kuehlschrank": zustaende(64, 130, _kuehlschrank, ("spalt", "finster", "offen"), _spalt),
        "spueler": zustaende(46, 60, _spueler, ("zu", "offen", "zu1800", "offen1800"), _anzeige),
        "lampenschein": zustaende(70, 36, _lampenschein, ("aus", "an")),
        "lampe": zustaende(26, 30, _lampe, ("aus", "an"), _birne),
        "wasserhahn": zustaende(22, 28, _wasserhahn, ("zu", "offen")),
        "tropfen": zustaende(10, 12, _tropfen, ("normal", "dick", "hoch")),
        "oma": oma.bilder(),
        "gehege": zustaende(68, 32, _gehege, ("da",)),
        "haeusl": zustaende(30, 24, _haeusl, ("da",)),
        "tuerl": zustaende(14, 30, _tuerl, ("offen", "zu")),
        "tisch": zustaende(100, 70, _tisch, ("da",)),
        "kranz": zustaende(48, 34, _adventkranz, ("brennt", "drei", "aus"), _flammen),
        "nuesse": zustaende(20, 10, _nuesse, ("zwei", "eine")),
        "papier": zustaende(40, 30, _papier, ("ganz", "eckig")),
    }
