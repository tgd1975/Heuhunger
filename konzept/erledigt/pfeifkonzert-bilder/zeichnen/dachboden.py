"""Der Dachboden: vorher und mit Dach."""
import math
import random
from PIL import ImageDraw
from mittel import B, CREME, GOLD, H, TINTE, beleuchte, blase, dunkler, klangstab, leiste, misch, neu, note, rausch, schatten, schreibe, setze, umrande, verlauf
from leute import FILZ, bilch, held, laterne, magierhut
from figuren import draw
from haus import KALT, WARM, flocke, flocken

BRETT, BALKEN, BALKEN_HELL, BALKEN_TIEF = (104, 80, 76), (138, 98, 74), (182, 134, 96), (76, 52, 50)
SOCKEN = ((214, 92, 84), (92, 134, 190), (236, 190, 96), (124, 168, 116), (180, 132, 186), (232, 224, 210), (226, 142, 96))


def koffer(b, h, farbe):
    im = neu(b, h + 4)
    d = ImageDraw.Draw(im)
    t = dunkler(farbe, 0.55)
    d.arc((b // 2 - 6, 0, b // 2 + 6, 9), 180, 360, fill=t, width=2)
    d.rounded_rectangle((0, 4, b - 1, h + 3), 2, fill=farbe, outline=t)
    d.line((2, 5, b - 3, 5), fill=misch(farbe, (255, 255, 255), 0.35))
    for x in (b // 5, b - b // 5 - 3):
        d.rectangle((x, 4, x + 3, h + 3), fill=dunkler(farbe, 0.75))
        d.rectangle((x, h // 2 + 2, x + 3, h // 2 + 5), fill=GOLD[2], outline=GOLD[0])
    return im


def schirm_offen(b, farbe):
    """Aufgespannt, von vorne"""
    h = b // 2
    im = neu(b, h + 4)
    d = ImageDraw.Draw(im)
    t = dunkler(farbe, 0.55)
    d.line((b // 2, 0, b // 2, 4), fill=t)
    d.pieslice((0, 3, b - 1, 3 + 2 * h), 180, 360, fill=farbe, outline=t)
    n = 5
    for i in range(n):  # Bogen am Saum ausschneiden
        x0 = i * (b - 1) / n
        d.pieslice((x0, h - 2, x0 + (b - 1) / n, h + 8), 180, 360, fill=(0, 0, 0, 0), outline=t)
    for i in range(1, n):
        d.line((b // 2, 4, i * (b - 1) / n, h), fill=dunkler(farbe, 0.76))
    d.rectangle((0, h + 2, b, h + 4), fill=(0, 0, 0, 0))
    d.arc((4, 6, b - 5, 2 * h), 200, 262, fill=misch(farbe, (255, 255, 255), 0.45))
    return im


def schirm_zu(farbe):
    im = neu(9, 44)
    d = ImageDraw.Draw(im)
    t = dunkler(farbe, 0.55)
    d.arc((2, 0, 8, 6), 180, 360, fill=BALKEN_TIEF, width=2)
    d.line((3, 3, 3, 14), fill=BALKEN_TIEF, width=2)
    d.polygon([(0, 14), (7, 14), (4, 42), (3, 42)], fill=farbe, outline=t)
    d.line((2, 16, 3, 36), fill=misch(farbe, (255, 255, 255), 0.35))
    return im


def socken(im, x, y, b, h, saat, anzahl):
    r = random.Random(saat)
    d = ImageDraw.Draw(im)
    for i in range(anzahl):
        u = r.uniform(-1, 1)
        px, py = x + u * b, y - r.random() * h * (1 - u * u) - 1
        f = r.choice(SOCKEN)
        t = dunkler(f, 0.6)
        s = r.choice((-1, 1))
        d.rounded_rectangle((px, py - 3, px + 8, py + 1), 1, fill=f, outline=t)
        d.rectangle((px + (6 if s > 0 else 0), py - 6, px + (9 if s > 0 else 3), py - 2), fill=f, outline=t)
        d.line((px + (6 if s > 0 else 0), py - 5, px + (9 if s > 0 else 3), py - 5), fill=(250, 246, 236))


def raum(luke_offen):
    im = neu(B, H, BRETT + (255,))
    d = ImageDraw.Draw(im)
    for y in range(0, 122, 9):  # Dachschalung
        d.line((0, y, B, y), fill=(84, 62, 62))
        for x in range(-20, B, 70):
            v = x + int(rausch(x, y, 4) * 40)
            d.line((v, y, v, y + 9), fill=(84, 62, 62))
    if luke_offen:
        d.polygon([(130, 8), (186, 8), (194, 44), (122, 44)], fill=(230, 224, 214), outline=BALKEN_TIEF)
        im.alpha_composite(verlauf(52, 30, (30, 40, 92), (84, 104, 168)), (132, 11))
        flocken(im, (134, 13, 182, 39), 14, 5)
        d.rectangle((118, 42, 198, 45), fill=(230, 224, 214), outline=BALKEN_TIEF)
    else:
        d.polygon([(130, 8), (186, 8), (194, 44), (122, 44)], fill=(120, 92, 82), outline=BALKEN_TIEF)
        for x in (143, 158, 173):
            d.line((x, 9, x + (x - 158) // 8, 43), fill=BALKEN_TIEF)
    # Giebel: schräge Balken
    for x0, x1 in ((-10, 92), (B + 10, B - 92)):
        d.polygon([(x0, 122), (x0 + (14 if x0 < 0 else -14), 122), (x1 + (12 if x0 < 0 else -12), -2), (x1, -2)], fill=BALKEN, outline=BALKEN_TIEF)
        d.line((x0 + (3 if x0 < 0 else -3), 120, x1 + (3 if x0 < 0 else -3), 0), fill=BALKEN_HELL)
    d.rectangle((0, 50, B, 57), fill=BALKEN, outline=BALKEN_TIEF)
    d.line((0, 51, B, 51), fill=BALKEN_HELL)
    # Boden
    d.rectangle((0, 120, B, H), fill=(136, 100, 80))
    d.line((0, 120, B, 120), fill=(76, 52, 50))
    for i, y in enumerate((127, 135, 144)):
        d.line((0, y, B, y), fill=(106, 76, 64))
        for x in range(0, B, 80):
            d.line((x + i * 27, y - 7, x + i * 27, y), fill=(106, 76, 64))
    # Spinnweben im Eck
    for a in range(4):
        d.line((0, 57 + a * 6, 8 + a * 7, 57), fill=(150, 136, 140))
    return im


def kram(im):
    """Alles, was später ein Dach wird, steht noch herum."""
    setze(im, koffer(40, 24, (150, 88, 66)), 34, 126)
    setze(im, koffer(32, 18, (92, 116, 128)), 36, 101)
    setze(im, koffer(34, 24, (166, 132, 82)), 268, 126)
    for i, f in enumerate(((190, 78, 76), (84, 124, 176), (214, 164, 82))):
        setze(im, schirm_zu(f), 68 + i * 9, 127)
    d = ImageDraw.Draw(im)
    d.polygon([(284, 126), (292, 98), (302, 104), (312, 96), (319, 126)], fill=(126, 142, 106), outline=(70, 82, 62))  # Zelt, zusammengelegt
    d.line((292, 100, 298, 124), fill=(160, 176, 134))
    d.line((312, 98, 306, 124), fill=(96, 110, 82))
    schreibe(im, 301, 113, "ZELT", (232, 226, 196), mitte=True)


def dachboden():
    im = raum(True)
    kram(im)
    socken(im, 150, 142, 30, 14, 5, 60)
    im = beleuchte(im, (0.5, 0.46, 0.66), [(176, 128, 74, WARM, 0.75), (158, 20, 60, KALT, 0.5)])
    # Säule aus kaltem Licht
    strahl = neu(B, H)
    s = ImageDraw.Draw(strahl)
    s.polygon([(134, 40), (182, 40), (208, 148), (96, 148)], fill=(176, 208, 255, 44))
    s.polygon([(144, 40), (172, 40), (184, 148), (118, 148)], fill=(196, 222, 255, 38))
    im.alpha_composite(strahl)
    flocken(im, (128, 46, 188, 118), 20, 9)
    stab = klangstab("C", 20).rotate(90, expand=True)
    im.alpha_composite(stab, (122, 124))
    setze(im, bilch("laterne"), 196, 146, schattig=36)
    setze(im, held("muffin"), 70, 148, schattig=38)
    setze(im, held("brownie", "maennchen"), 100, 148, schattig=24)
    blase(im, 204, 62, ["UM FÜNF VOR SECHS KANN", "DOCH KEIN MENSCH", "SCHLAFEN."], (190, 106))
    leiste(im, {0, 1, 2, 3, 4, 5, 6})
    return im


STERNE = ((136, 106), (150, 92), (168, 88), (182, 104), (160, 100), (146, 112), (174, 114))


def sterne_still(im):
    d = ImageDraw.Draw(im)
    d.point(STERNE, fill=(255, 226, 140))
    d.point([(159, 87), (161, 87), (160, 86), (160, 88), (160, 87)], fill=(255, 240, 180))


def dach_im_dach(himmel=sterne_still, gepfiffen="DACH"):
    """himmel zeichnet, was unter dem kleinen Dach leuchtet."""
    im = raum(False)
    d = ImageDraw.Draw(im)
    im = beleuchte(im, (0.36, 0.33, 0.54), [(160, 112, 120, WARM, 0.75), (262, 132, 60, WARM, 0.7)])
    # das Innere: finster, eng und weich
    d = ImageDraw.Draw(im)
    d.polygon([(118, 146), (118, 104), (160, 72), (202, 104), (202, 146)], fill=(38, 28, 52))
    himmel(im)
    socken(im, 156, 146, 36, 10, 6, 54)
    setze(im, bilch("schlaeft"), 162, 137)
    d = ImageDraw.Draw(im)
    for i, (x, y) in enumerate(((132, 116), (126, 109), (121, 100))):
        schreibe(im, x, y, "Z", ((150, 160, 214), (176, 186, 232), (206, 214, 250))[i])
    # Wände aus Koffern
    for x, y, b, h, f in ((104, 147, 30, 20, (150, 88, 66)), (108, 124, 26, 17, (92, 116, 128)), (216, 147, 32, 20, (166, 132, 82)), (212, 124, 26, 17, (150, 100, 120))):
        setze(im, koffer(b, h, f), x, y)
    # Zeltplane und Schirme als Schuppen
    d.polygon([(96, 108), (158, 66), (164, 66), (226, 108), (220, 113), (162, 76), (158, 76), (102, 113)], fill=(126, 142, 106), outline=(60, 72, 56))
    d.line((98, 107, 158, 67), fill=(176, 192, 146))
    for x, y, b, f in ((100, 113, 40, (190, 78, 76)), (221, 113, 40, (84, 124, 176)), (124, 98, 42, (214, 164, 82)), (197, 98, 42, (150, 100, 160)), (146, 83, 40, (92, 150, 132)), (175, 83, 40, (214, 120, 90))):
        setze(im, schirm_offen(b, f), x, y)
    im.alpha_composite(magierhut(), (152, 50))
    for x, y in ((92, 74), (226, 70), (134, 48), (190, 50)) if gepfiffen else ():
        note(im, x, y)
    setze(im, draw("muffin", "stehen"), 58, 148, schattig=38)
    setze(im, held("brownie", "maennchen"), 262, 148, schattig=24)
    im.alpha_composite(laterne(), (276, 136))
    leiste(im, {0, 1, 2, 3, 4, 5, 6}, gepfiffen, "", {6} if gepfiffen else ())
    return im
