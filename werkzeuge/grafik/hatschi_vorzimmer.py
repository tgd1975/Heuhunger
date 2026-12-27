"""Hatschi: weitere Kulissen. Zwei fürs Badezimmer, fünf fürs Vorzimmer, eine fürs Heu-Zimmer."""
import math
import random
from PIL import ImageDraw
from figuren import h as rausch
from hatschi_bad import B, H, ente, flasche, handtuch, wand
from hatschi_socken import RINGEL
from heu import haufen
from stift import dunkler, dunst, misch, neu

HOLZ, HOLZ_TIEF = (176, 124, 80), (120, 78, 48)


# --- Badezimmer, Fortsetzung -------------------------------------------------------

def abfluss():
    """Unter dem Waschbecken: Rohre, Knie und ein großer Siphon."""
    im = wand((198, 222, 226), (104, 160, 190), 4)
    d = ImageDraw.Draw(im)
    rohr, licht, tief = (176, 190, 204), (222, 232, 240), (124, 140, 160)

    def leitung(x0, y0, x1, y1):
        d.rectangle((x0, y0, x1, y1), fill=rohr, outline=tief)
        if x1 - x0 > y1 - y0:
            d.line((x0 + 1, y0 + 2, x1 - 1, y0 + 2), fill=licht)
        else:
            d.line((x0 + 2, y0 + 1, x0 + 2, y1 - 1), fill=licht)

    leitung(154, 12, 166, 84)
    d.arc((128, 66, 166, 112), 0, 180, fill=tief, width=13)
    d.arc((130, 68, 164, 110), 0, 180, fill=rohr, width=9)
    leitung(128, 58, 140, 92)
    leitung(60, 54, 140, 64)
    leitung(56, 54, 68, 172)
    leitung(240, 20, 250, 172)
    leitung(240, 116, 312, 126)
    for x, y in ((150, 40), (52, 110), (236, 70), (236, 140)):
        d.rectangle((x, y, x + 20 if x != 52 else x + 20, y + 7), fill=(150, 164, 182), outline=tief)
    d.ellipse((262, 108, 280, 134), fill=(226, 120, 100), outline=(150, 70, 60))  # Absperrhahn
    d.ellipse((268, 116, 274, 126), fill=(250, 200, 180))
    for x, y in ((146, 122), (160, 134), (152, 150)):  # Tropfen
        d.polygon([(x, y - 4), (x - 2, y), (x + 2, y)], fill=(150, 200, 230))
        d.ellipse((x - 2, y - 1, x + 2, y + 3), fill=(150, 200, 230))
    d.rectangle((92, 146, 112, 172), fill=(240, 176, 120), outline=(170, 110, 70))  # Kübel
    d.arc((92, 134, 112, 158), 180, 360, fill=(150, 160, 176))
    return im


def vorhang():
    """Ein Duschvorhang mit großen Punkten, an Ringen aufgehängt."""
    im = wand((214, 218, 238), (170, 150, 214), 6)
    d = ImageDraw.Draw(im)
    d.rectangle((8, 16, 312, 19), fill=(176, 186, 204), outline=(140, 150, 170))
    for x in range(12, 310):
        falte = math.sin(x * 0.26) * 0.5 + 0.5
        unten = 160 + round(math.sin(x * 0.26) * 3)
        d.line((x, 24, x, unten), fill=misch((186, 200, 236), (232, 238, 252), falte))
    for i, x in enumerate(range(24, 306, 28)):
        for j, y in enumerate(range(40, 156, 26)):
            r = 6
            xx = x + (14 if j % 2 else 0)
            if xx < 304:
                d.ellipse((xx - r, y - r, xx + r, y + r), fill=[(244, 176, 190), (250, 220, 150), (170, 214, 200)][(i + j) % 3])
    for x in range(14, 310, 24):
        d.ellipse((x - 3, 15, x + 3, 25), outline=(140, 150, 170))
    return im


# --- Vorzimmer ---------------------------------------------------------------------

def tapete(grund, muster, saat, streifen=True):
    """Gestreifte Tapete, unten eine Holzleiste und dunkler Dielenboden."""
    im = neu(B, H, grund + (255,))
    d = ImageDraw.Draw(im)
    for x in range(0, B, 20):
        if streifen:
            d.rectangle((x, 0, x + 9, H), fill=misch(grund, (255, 255, 255), 0.22))
        for y in range(10 + (x // 20 % 2) * 12, 128, 24):  # kleine Blüten
            for a, b in ((0, -2), (2, 0), (0, 2), (-2, 0)):
                d.point((x + 5 + a, y + b), fill=misch(grund, muster, 0.6))
            d.point((x + 5, y), fill=misch(grund, muster, 0.9))
    d.rectangle((0, 136, B, H), fill=misch(HOLZ, (255, 236, 210), 0.35))
    d.rectangle((0, 134, B, 137), fill=misch(HOLZ, (255, 255, 255), 0.5))
    d.line((0, 138, B, 138), fill=HOLZ_TIEF)
    for x in range(0, B, 16):  # Täfelung
        d.rectangle((x + 2, 142, x + 13, 170), outline=misch(HOLZ, HOLZ_TIEF, 0.35))
    return im


def bild(d, x, y, b, h, motiv):
    d.rectangle((x, y, x + b, y + h), fill=(196, 150, 80), outline=(130, 90, 44))
    d.rectangle((x + 3, y + 3, x + b - 3, y + h - 3), fill=motiv)


def schirm(d, x, y, farbe):
    """Zugeklappter Regenschirm, Spitze unten bei (x, y)."""
    d.polygon([(x, y), (x - 4, y - 30), (x + 4, y - 30)], fill=farbe, outline=dunkler(farbe, 0.6))
    d.line((x, y - 30, x, y - 38), fill=HOLZ_TIEF, width=2)
    d.arc((x, y - 44, x + 8, y - 36), 180, 360, fill=HOLZ_TIEF, width=2)


def schirmstaender(d, x, y):
    for i, f in enumerate(((90, 130, 180), (214, 100, 90), (120, 160, 110))):
        schirm(d, x + 6 + i * 7, y - 6, f)
    d.rectangle((x, y - 22, x + 26, y), fill=(160, 110, 80), outline=(100, 64, 44))
    for a in range(x + 4, x + 25, 5):
        d.line((a, y - 20, a, y - 2), fill=(130, 86, 60))


def schuh(d, x, y, farbe, stiefel=False):
    t = dunkler(farbe, 0.6)
    if stiefel:
        d.rectangle((x, y - 18, x + 7, y - 2), fill=farbe, outline=t)
    d.rounded_rectangle((x, y - 7, x + 15, y - 1), 3, fill=farbe, outline=t)
    d.line((x, y, x + 15, y), fill=(80, 60, 60))
    if not stiefel:
        d.line((x + 6, y - 7, x + 10, y - 5), fill=(250, 246, 236))


def mantel(d, x, y, farbe):
    t = dunkler(farbe, 0.7)
    d.rectangle((x + 8, y - 5, x + 10, y), fill=(150, 130, 90))
    d.polygon([(x + 4, y), (x + 14, y), (x + 20, y + 14), (x + 17, y + 50), (x + 1, y + 50), (x - 2, y + 14)], fill=farbe, outline=t)
    d.line((x + 9, y + 2, x + 9, y + 49), fill=t)
    for a in (12, 22, 32):
        d.point((x + 11, y + a), fill=(250, 230, 180))


def zugluft():
    im = tapete((236, 214, 180), (206, 130, 100), 11)
    d = ImageDraw.Draw(im)
    d.rectangle((14, 24, 70, 118), fill=(176, 214, 236), outline=(170, 120, 80), width=4)  # offenes Fenster
    d.line((42, 26, 42, 116), fill=(170, 120, 80), width=2)
    d.polygon([(70, 24), (96, 34), (96, 126), (70, 118)], fill=(206, 226, 238), outline=(170, 120, 80))
    for i in range(5):  # Vorhang weht herein
        y = 26 + i * 18
        d.arc((60 + i * 4, y - 6, 126 + i * 7, y + 22), 190, 330, fill=(250, 250, 252), width=5)
    d.rectangle((236, 30, 298, 172), fill=(190, 136, 92), outline=(120, 78, 48), width=2)  # Haustür
    for y in (40, 104):
        d.rectangle((246, y, 288, y + 50), outline=(140, 94, 60), width=2)
    d.ellipse((286, 98, 293, 105), fill=(244, 206, 110), outline=(150, 110, 50))
    r = random.Random(4)
    for _ in range(9):  # Blätter im Wind
        x, y = r.randint(90, 230), r.randint(30, 126)
        d.ellipse((x, y, x + 5, y + 2), fill=(206, 150, 80) if r.random() < 0.5 else (150, 170, 90))
    return im


def schuhregal():
    im = tapete((222, 222, 196), (150, 160, 110), 12)
    d = ImageDraw.Draw(im)
    d.rectangle((20, 40, 300, 172), fill=(206, 170, 130), outline=(150, 108, 72), width=2)
    r = random.Random(7)
    farben = [(204, 110, 96), (110, 150, 190), (130, 170, 120), (220, 180, 100), (150, 120, 170), (120, 110, 120)]
    for zeile, y in enumerate((48, 90, 132)):
        d.rectangle((22, y + 38, 298, y + 41), fill=(170, 124, 84))
        for x in range(28, 286, 22):
            if r.random() < 0.82:
                schuh(d, x, y + 37, r.choice(farben), r.random() < 0.25)
    mantelhaken = [(48, (190, 120, 120)), (150, (120, 150, 180)), (250, (150, 170, 120))]
    for x, _ in mantelhaken:
        d.rectangle((x, 14, x + 2, 22), fill=(150, 110, 60))
    return im


def licht():
    im = tapete((206, 192, 206), (130, 110, 150), 13)
    im = dunst(im, (150, 140, 176), 0.24)
    d = ImageDraw.Draw(im)
    kegel = neu(B, H)
    k = ImageDraw.Draw(kegel)
    for i in range(5):
        k.polygon([(150 - i, 50), (170 + i, 50), (206 + i * 9, 172), (114 - i * 9, 172)], fill=(255, 240, 176, 34))
    im.alpha_composite(kegel)
    d.line((160, 12, 160, 36), fill=(90, 70, 80), width=2)
    d.polygon([(148, 36), (172, 36), (184, 54), (136, 54)], fill=(240, 160, 90), outline=(150, 90, 50))
    d.ellipse((150, 48, 170, 62), fill=(255, 252, 220))
    mantel(d, 30, 60, (150, 120, 150))
    mantel(d, 62, 60, (120, 140, 150))
    d.rectangle((20, 52, 92, 56), fill=(150, 110, 80))
    schirmstaender(d, 268, 172)
    bild(d, 238, 40, 40, 30, (190, 210, 200))
    r = random.Random(9)
    for _ in range(26):  # Staub im Licht
        y = r.randint(62, 166)
        x = 160 + r.randint(-1, 1) * r.randint(0, 10 + (y - 50) // 3)
        d.point((x, y), fill=(255, 255, 255))
    return im


def foehn():
    im = tapete((240, 206, 196), (210, 110, 120), 14)
    d = ImageDraw.Draw(im)
    d.ellipse((122, 18, 198, 104), fill=(196, 216, 226), outline=(200, 150, 80), width=4)  # Spiegel
    d.line((140, 80, 170, 34), fill=(230, 240, 246), width=3)
    d.rectangle((96, 118, 224, 172), fill=(190, 136, 96), outline=(120, 78, 48), width=2)  # Kommode
    for y in (124, 148):
        for x in (102, 164):
            d.rectangle((x, y, x + 54, y + 19), outline=(140, 94, 60), width=2)
            d.ellipse((x + 24, y + 7, x + 30, y + 12), fill=(244, 206, 110))
    d.rectangle((90, 114, 230, 118), fill=(210, 160, 116), outline=(120, 78, 48))
    d.ellipse((108, 92, 134, 114), fill=(232, 110, 96), outline=(150, 60, 56))  # Föhn
    d.rectangle((128, 96, 150, 108), fill=(100, 106, 124), outline=(60, 64, 80))
    d.rectangle((116, 106, 124, 116), fill=(232, 110, 96), outline=(150, 60, 56))
    for i in range(3):
        d.arc((150 + i * 12, 94, 164 + i * 12, 110), 300, 60, fill=(255, 250, 240), width=2)
    mantel(d, 34, 50, (170, 130, 160))
    mantel(d, 262, 50, (130, 160, 150))
    for x in (28, 256):
        d.rectangle((x, 42, x + 30, 45), fill=(150, 110, 80))
    return im


def koenig():
    """Der Garderobenkasten als Thronsaal: Sockenberge und ein roter Teppich."""
    im = tapete((214, 178, 168), (150, 60, 70), 15)
    d = ImageDraw.Draw(im)
    d.rectangle((110, 12, 210, 172), fill=(150, 98, 66), outline=(92, 56, 36), width=3)
    d.rectangle((116, 20, 204, 172), fill=(108, 68, 56))
    d.line((116, 34, 204, 34), fill=(190, 150, 90), width=3)
    for i, x in enumerate(range(122, 200, 13)):  # Socken auf der Stange
        a, b = RINGEL[i % len(RINGEL)]
        a = misch(a, (150, 110, 100), 0.45)[:3]
        b = misch(b, (150, 110, 100), 0.45)[:3]
        for k in range(26):
            d.line((x, 36 + k, x + 6, 36 + k), fill=b if k // 3 % 2 else a)
        d.ellipse((x, 58, x + 11, 66), fill=a)
    d.polygon([(136, 138), (184, 138), (236, 180), (84, 180)], fill=(190, 70, 74))
    d.line((138, 138, 90, 180), fill=(240, 196, 100), width=2)
    d.line((182, 138, 230, 180), fill=(240, 196, 100), width=2)
    r = random.Random(3)
    for seite in (0, 1):  # Berge links und rechts
        for _ in range(70):
            x = r.triangular(4, 96, 8 if not seite else 92)
            hoch = 34 * (1 - x / 104) if not seite else 34 * (x / 104)
            y = 172 - r.random() * hoch
            x = x + (216 if seite else 0)
            a, b = r.choice(RINGEL)
            a, b = misch(a, (190, 150, 140), 0.3)[:3], misch(b, (190, 150, 140), 0.3)[:3]
            d.ellipse((x, y - 5, x + 11, y), fill=a, outline=dunkler(a, 0.7))
            d.line((x + 4, y - 4, x + 4, y - 1), fill=b)
            d.line((x + 7, y - 4, x + 7, y - 1), fill=b)
    for x in (28, 268):
        bild(d, x, 40, 26, 34, (150, 110, 130))
        d.ellipse((x + 8, 50, x + 18, 62), fill=(214, 78, 72))
        d.polygon([(x + 8, 49), (x + 10, 45), (x + 13, 49), (x + 16, 45), (x + 18, 49)], fill=(244, 196, 72))
    return im


def heuzimmer():
    """Bonus: ein Zimmer voller Heu, in dem es Salat regnet."""
    im = neu(B, H, (252, 236, 186, 255))
    d = ImageDraw.Draw(im)
    for i in range(12):  # Sonnenstrahlen
        w = math.tau * i / 12
        d.polygon([(160, 60), (160 + math.cos(w) * 320, 60 + math.sin(w) * 320), (160 + math.cos(w + 0.26) * 320, 60 + math.sin(w + 0.26) * 320)], fill=(255, 246, 208))
    d.ellipse((126, 26, 194, 94), fill=(255, 250, 222))
    im.alpha_composite(haufen(150, 70, 31, 10, 40, (3, 4, 5, 6), 2.6, 6, 0.2), (-20, 112))
    im.alpha_composite(haufen(170, 84, 32, 10, 40, (3, 4, 5, 6), 2.6, 6, 0.2), (176, 98))
    return dunst(im, (255, 244, 210), 0.2)


MEHR = {"abfluss": abfluss, "vorhang": vorhang, "zugluft": zugluft, "schuhregal": schuhregal, "licht": licht, "foehn": foehn, "koenig": koenig, "bonus": heuzimmer}
