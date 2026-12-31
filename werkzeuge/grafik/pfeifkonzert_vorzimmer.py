"""Das Vorzimmer mit der Uhr und der Stiege. Kulisse 640 x 150, im Mai eine zweite mit offener Dachbodentür und Sonne."""
import math
from PIL import Image, ImageDraw
from figuren import h as rausch
from pfeifkonzert_figuren import figur
from pfeifkonzert_leute import ahnenbild
from pfeifkonzert_mittel import (CREME, GOLD, HOLZ, HOLZ_HELL, HOLZ_TIEF, SPIEGEL, TINTE, TOENE, beleuchte, dunkler, flocken,
                                 funkel, liegender_stab, misch, neu, schreibe, verlauf, zustaende)

NAME = "vorzimmer"
B, H = 640, 150
LICHT = dict(umgebung=(0.56, 0.5, 0.66), lampen=[(130, 26, 120, (1, 0.82, 0.56), 0.45), (430, 30, 150, (1, 0.8, 0.5), 0.62),
                                                  (540, 128, 62, (1, 0.8, 0.36), 0.8)])
LICHT_JE = {}
OHNE_LICHT = {"stiegenlicht"}
SONNE = dict(umgebung=(0.82, 0.76, 0.72), lampen=[(60, 72, 190, (1, 0.9, 0.6), 0.5), (625, 20, 130, (1, 0.9, 0.66), 0.45),
                                                   (430, 40, 150, (1, 0.92, 0.7), 0.3)])

# Acht Stufen von STUFE_X nach rechts hinauf
STUFE_X, STUFE_B, STUFE_H, FUSS = 536, 13, 12, 134


def stufen(im, x0, boden):
    d = ImageDraw.Draw(im)
    for i in range(8):
        sx, sy = x0 + i * STUFE_B, boden - (i + 1) * STUFE_H
        d.rectangle((sx, sy, x0 + 8 * STUFE_B, boden), fill=misch(HOLZ, (60, 36, 40), 0.18 + i * 0.02))
        d.rectangle((sx, sy, x0 + 8 * STUFE_B, sy + 2), fill=HOLZ_HELL)
        d.line((sx, sy + 3, x0 + 8 * STUFE_B, sy + 3), fill=HOLZ_TIEF)
        d.line((sx, sy + 3, sx, sy + STUFE_H), fill=HOLZ_TIEF)
    for i in range(8):
        schreibe(im, x0 + i * STUFE_B + STUFE_B // 2, boden - (i + 1) * STUFE_H + 5, "CDEFGAHC"[i], (232, 190, 130), mitte=True)


def wand():
    grund, muster = (186, 160, 150), (150, 92, 96)
    im = neu(B, H, grund + (255,))
    d = ImageDraw.Draw(im)
    for x in range(0, B, 20):
        d.rectangle((x, 0, x + 9, 100), fill=misch(grund, (255, 255, 255), 0.12))
        for y in range(8 + (x // 20 % 2) * 11, 72, 22):
            d.point([(x + 5, y - 2), (x + 7, y), (x + 5, y + 2), (x + 3, y), (x + 5, y)], fill=muster)
    d.rectangle((0, 100, B, 126), fill=(168, 122, 88))  # Vertäfelung
    d.line((0, 99, B, 99), fill=(220, 176, 130))
    for x in range(0, B, 18):
        d.rectangle((x + 2, 104, x + 15, 123), outline=(136, 94, 68))
    d.rectangle((0, 126, B, H), fill=(168, 122, 92))  # Boden
    d.line((0, 126, B, 126), fill=(110, 74, 58))
    for i, y in enumerate(range(131, H, 6)):
        d.line((0, y, B, y), fill=(146, 102, 78))
        for x in range(i * 37 % 90, B, 90):
            d.line((x, y - 5, x, y), fill=(146, 102, 78))
    # Fußabstreifer vor der Kellertür und Schuhe unter den Mänteln
    d.rectangle((230, 135, 274, 142), fill=(132, 108, 76), outline=(92, 72, 52))
    for x in (342, 356):
        d.rounded_rectangle((x, 122, x + 11, 128), 2, fill=(86, 66, 76), outline=(48, 34, 46))
    return im


def _dachtuer(im, offen):
    """Oben an der Stiege, die Tür zum Dachboden."""
    d = ImageDraw.Draw(im)
    d.rectangle((612, 0, 639, 38), fill=(236, 226, 206), outline=(140, 120, 108))
    if offen:
        d.rectangle((615, 3, 637, 37), fill=(255, 232, 160))
        d.polygon([(615, 3), (621, 7), (621, 34), (615, 37)], fill=(116, 78, 60), outline=(66, 40, 38))
        d.line((626, 4, 630, 36), fill=(255, 250, 220))
    else:
        d.rectangle((615, 3, 637, 37), fill=(116, 78, 60), outline=(66, 40, 38))
        for x in (623, 630):
            d.line((x, 4, x, 36), fill=(84, 54, 46))
        d.ellipse((618, 20, 621, 23), fill=GOLD[2], outline=GOLD[0])


def _kulisse(mai):
    im = wand()
    stufen(im, STUFE_X, FUSS)
    _dachtuer(im, mai)
    staub = neu(B, H)
    ImageDraw.Draw(staub).rounded_rectangle((20, 130, 530, 146), 7, fill=(226, 206, 190, 70))
    im.alpha_composite(staub)
    im = beleuchte(im, **(SONNE if mai else LICHT))
    if mai:  # die Sonne fällt schräg durchs Fenster auf den Boden
        strahl = neu(B, H)
        s = ImageDraw.Draw(strahl)
        s.polygon([(46, 50), (76, 50), (190, 146), (96, 146)], fill=(255, 236, 160, 50))
        s.polygon([(52, 52), (68, 52), (160, 146), (120, 146)], fill=(255, 244, 190, 46))
        im.alpha_composite(strahl)
        d = ImageDraw.Draw(im)
        for x, y in ((100, 100), (130, 116), (90, 84), (150, 134), (116, 128), (78, 70)):
            d.point((x, y), fill=(255, 250, 220))
    return im


def kulissen():
    return {"vorzimmer": _kulisse(False), "vorzimmer-mai": _kulisse(True)}


def _spalt(im, d, name):
    """Ein ausgebrochenes Brett unterm Fenster, gerade breit genug für ein Meerschweinchen mit Helm."""
    d.polygon([(4, 15), (4, 7), (7, 3), (10, 5), (13, 1), (17, 4), (20, 2), (23, 7), (23, 15)], fill=(62, 40, 44), outline=(44, 26, 34))
    d.line([(3, 14), (3, 6), (7, 2), (10, 4), (13, 0), (17, 3), (20, 1), (24, 6), (24, 14)], fill=(214, 170, 126))


def _spalt_glut(im, d, name):
    d.polygon([(7, 15), (7, 8), (10, 7), (13, 4), (17, 7), (20, 8), (20, 15)], fill=(120, 140, 206))
    d.rectangle((7, 13, 20, 15), fill=(214, 230, 255))  # draußen liegt Schnee
    d.point([(10, 9), (16, 8), (18, 11), (12, 11)], fill=(255, 255, 255))
    d.polygon([(6, 16), (21, 16), (27, 19), (0, 19)], fill=(196, 220, 255, 90))


def _fenster(im, d, name):
    mai = name == "mai"
    d.rectangle((0, 0, 43, 49), fill=(232, 224, 208), outline=(150, 136, 124))
    if mai:
        im.alpha_composite(verlauf(38, 44, (120, 190, 244), (214, 238, 255)), (3, 3))
    else:
        im.alpha_composite(verlauf(38, 44, (34, 44, 92), (74, 92, 150)), (3, 3))
        flocken(im, (5, 5, 39, 44), 14, 7)
    d = ImageDraw.Draw(im)
    if mai:
        d.ellipse((24, 7, 36, 19), fill=(255, 236, 130), outline=(246, 196, 70))
        for x in range(3, 40, 6):  # Wiese
            d.ellipse((x - 4, 38, x + 6, 50), fill=(116, 178, 76))
        d.rectangle((3, 45, 40, 46), fill=(74, 134, 58))
    else:  # zugefrorene Ecken
        for ecke in ([(3, 46), (3, 30), (8, 36), (10, 42), (18, 46)], [(40, 46), (40, 32), (34, 40), (26, 46)], [(3, 3), (14, 3), (8, 7), (3, 12)]):
            d.polygon(ecke, fill=(206, 228, 250), outline=(236, 246, 255))
    d.rectangle((20, 3, 23, 46), fill=(232, 224, 208))
    d.rectangle((3, 23, 40, 25), fill=(232, 224, 208))
    d.rectangle((0, 49, 43, 55), fill=(240, 232, 216), outline=(150, 136, 124))


def _fenster_glut(im, d, name):
    if name != "mai":
        return
    d.rectangle((3, 40, 10, 49), fill=(214, 224, 232), outline=(92, 120, 150))  # die Vase
    d.line((4, 43, 9, 43), fill=(150, 190, 220))
    for x, y in ((2, 31), (7, 27), (12, 33)):  # Kornblumen
        d.line((x, y, 7, 40), fill=(74, 134, 58))
        d.polygon([(x - 3, y), (x - 1, y - 1), (x, y - 3), (x + 1, y - 1), (x + 3, y), (x + 1, y + 1), (x, y + 3), (x - 1, y + 1)], fill=(84, 124, 226), outline=(48, 66, 150))
        d.point((x, y), fill=(216, 200, 250))


def _kaefer(im, d, name):
    """Sitzt am Fensterbrett, schaut nach rechts."""
    rot, rand, schwarz = (208, 52, 48), (104, 26, 40), (40, 34, 46)
    hoch = 0 if name in ("schlaeft", "wach") else 3
    if name.startswith("fliegt"):  # Flügel oben
        spitz = 0 if name == "fliegt1" else 3
        d.ellipse((1, spitz, 7, spitz + 5), fill=(222, 232, 250), outline=(140, 160, 200))
        d.ellipse((6, 3 - spitz, 12, 8 - spitz), fill=(222, 232, 250), outline=(140, 160, 200))
    kopf_y = 9 - hoch if name != "schlaeft" else 10 - hoch
    d.ellipse((10, kopf_y - 2, 14, kopf_y + 2), fill=schwarz)
    d.pieslice((2, 5 - hoch, 12, 18 - hoch), 180, 360, fill=rot, outline=rand)
    d.line((3, 11 - hoch, 11, 11 - hoch), fill=rand)
    d.point([(5, 8 - hoch), (8, 7 - hoch), (7, 10 - hoch), (10, 10 - hoch)], fill=schwarz)
    d.point((5, 6 - hoch), fill=(250, 170, 150))
    if name == "schlaeft":
        d.line((12, 10, 13, 10), fill=(255, 255, 255))  # zugekniffenes Auge
        for x, y in ((11, 1), (13, 3)):
            d.line([(x, y), (x + 2, y), (x, y + 2), (x + 2, y + 2)], fill=(232, 236, 255))
    else:
        d.point([(12, kopf_y - 1), (13, kopf_y - 1)], fill=(255, 255, 255))
        d.line((12, kopf_y - 2, 13, kopf_y - 5), fill=schwarz)
        d.line((13, kopf_y - 2, 15, kopf_y - 4), fill=schwarz)
        for x in (4, 7, 10):
            d.line((x, 12 - hoch, x - 1, 13 - hoch), fill=schwarz)


def _tuer_kueche(im, d, name):
    d.rectangle((0, 0, 39, 99), fill=(236, 226, 206), outline=(140, 120, 108))
    d.line((1, 1, 38, 1), fill=(252, 246, 232))
    if name == "offen":
        d.rectangle((3, 3, 36, 98), fill=(232, 200, 150))  # warmes Licht aus der Küche
        d.rectangle((3, 68, 36, 98), fill=(178, 150, 128))
        d.rectangle((24, 34, 36, 98), fill=(216, 224, 230), outline=(132, 146, 160))  # ein Eck vom Kühlschrank
        d.line((27, 42, 27, 58), fill=(132, 146, 160), width=2)
        d.polygon([(3, 3), (10, 9), (10, 94), (3, 98)], fill=(186, 150, 122), outline=(110, 82, 68))
    else:
        d.rectangle((3, 3, 36, 98), fill=(176, 140, 112), outline=(110, 82, 68))
        for y in (9, 52):
            d.rectangle((8, y, 31, y + 38), outline=(132, 100, 82))
            d.line((9, y + 1, 30, y + 1), fill=(212, 178, 146))
        d.ellipse((30, 50, 34, 54), fill=GOLD[2], outline=GOLD[0])


def _spiegel(im, d, name):
    d.ellipse((0, 0, 29, 63), fill=GOLD[1], outline=GOLD[0])
    d.arc((1, 1, 28, 62), 150, 280, fill=GOLD[3])
    glas = neu(30, 64)
    g = ImageDraw.Draw(glas)
    g.ellipse((4, 4, 25, 59), fill=(146, 172, 190))
    bild = neu(30, 64)
    if name != "leer":  # wer davorsteht, schaut heraus
        wer, pose = {"muffin": ("muffin", "stehen"), "brownie": ("brownie", "stehen"), "finster": ("brownie", "finster")}[name]
        tier = figur(wer, pose)
        tier = tier.crop(tier.getbbox()).transpose(SPIEGEL)
        if wer == "muffin":  # liegt breit da: im Oval sieht man den Kopf mit Hut
            tier = tier.crop((0, 0, 26, tier.height))
        bild.paste(tier, (15 - tier.width // 2 + 1, 52 - tier.height), tier)
    maske = glas.getchannel("A")
    glas.paste(bild, (0, 0), Image.composite(bild.getchannel("A"), Image.new("L", bild.size, 0), maske))
    im.alpha_composite(glas)
    d = ImageDraw.Draw(im)
    if name == "finster":  # zwei schauen sich an: über dem Kopf blitzt es
        for x in (6, 17):
            d.line([(x, 13), (x + 3, 9), (x + 2, 14), (x + 6, 11)], fill=(120, 30, 44), width=2)
    d.line((8, 18, 15, 8), fill=(214, 232, 240), width=2)
    d.line((8, 27, 20, 10), fill=(182, 208, 222))
    d.ellipse((4, 4, 25, 59), outline=GOLD[0])


def _kellertuer(im, d, name):
    d.rectangle((2, 8, 43, 105), fill=(236, 226, 206), outline=(140, 120, 108))
    d.rectangle((0, 0, 45, 8), fill=(196, 150, 104), outline=(120, 84, 60))
    schreibe(im, 23, 2, "KELLER", (84, 48, 48), mitte=True)
    d = ImageDraw.Draw(im)
    if name == "offen":  # Stiege hinunter ins Finstere, es zieht
        d.rectangle((6, 12, 39, 104), fill=(28, 20, 40))
        for i in range(4):
            y = 82 + i * 6
            d.rectangle((10 + i * 3, y, 39, y + 2), fill=(96 - i * 12, 74 - i * 10, 84 - i * 8))
        d.polygon([(6, 12), (15, 18), (15, 99), (6, 104)], fill=(86, 118, 104), outline=(48, 72, 66))
        for y in (42, 58, 70):
            d.line([(20, y), (26, y - 2), (32, y), (38, y - 2)], fill=(150, 170, 214))
    else:
        d.rectangle((6, 12, 39, 104), fill=(86, 118, 104), outline=(48, 72, 66))
        for y in (17, 60):
            d.rectangle((11, y, 34, y + 36), outline=(58, 84, 76))
            d.line((12, y + 1, 33, y + 1), fill=(124, 156, 138))
        d.ellipse((33, 55, 37, 59), fill=GOLD[2], outline=GOLD[0])


def _maentel(im, d, name):
    d.rectangle((2, 3, 53, 6), fill=HOLZ, outline=HOLZ_TIEF)
    for x, f in ((5, (150, 70, 70)), (31, (74, 96, 142))):
        d.rectangle((x + 8, 4, x + 10, 10), fill=GOLD[1])
        tief, hell = dunkler(f, 0.6), misch(f, (255, 255, 255), 0.2)
        d.polygon([(x + 5, 9), (x + 14, 9), (x + 18, 22), (x + 16, 65), (x + 2, 65), (x, 22)], fill=f, outline=tief)
        if name == "winkt":  # die Ärmel gehen in die Höhe
            d.line([(x + 3, 22), (x - 2, 14), (x + 1, 2)], fill=tief, width=6, joint="curve")
            d.line([(x + 3, 22), (x - 2, 14), (x + 1, 2)], fill=f, width=4, joint="curve")
            d.line((x + 16, 24, x + 17, 46), fill=tief, width=5)
            d.line((x + 16, 24, x + 17, 46), fill=hell, width=3)
            d.ellipse((x - 1, 0, x + 3, 4), fill=tief)
        else:
            for sx in (x + 2, x + 16):
                d.line((sx, 24, sx, 48), fill=hell)
        if name == "offen":  # die Knöpfe sind aufgesprungen, das Futter schaut heraus
            d.polygon([(x + 7, 12), (x + 13, 12), (x + 16, 64), (x + 4, 64)], fill=(232, 214, 176), outline=tief)
            d.line((x + 10, 14, x + 10, 63), fill=(196, 170, 130))
            for y in (20, 34, 48):
                d.point([(x + 3, y), (x + 4, y - 1), (x + 17, y + 4), (x + 16, y + 3)], fill=GOLD[3])
        else:
            d.line((x + 9, 11, x + 9, 64), fill=dunkler(f, 0.7))
            for y in (18, 30, 42, 54):
                d.rectangle((x + 10, y, x + 11, y + 1), fill=GOLD[2])


def _uhr(im, d, name):
    """Der Kasten ohne Zeiger, Scheibe, Pendel und Türl. 68 x 104, die Kastenkante ist bei x 4."""
    d.polygon([(2, 8), (34, 0), (66, 8)], fill=HOLZ, outline=HOLZ_TIEF)
    d.line((10, 6, 34, 1), fill=HOLZ_HELL)
    d.rectangle((4, 8, 64, 102), fill=HOLZ, outline=HOLZ_TIEF)
    d.line((5, 9, 5, 101), fill=HOLZ_HELL)
    d.line((6, 9, 62, 9), fill=HOLZ_HELL)
    d.rectangle((1, 96, 67, 103), fill=HOLZ, outline=HOLZ_TIEF)
    d.line((2, 97, 66, 97), fill=HOLZ_HELL)
    mx, my = 34, 26
    d.ellipse((mx - 16, my - 16, mx + 16, my + 16), fill=GOLD[1], outline=GOLD[0])
    d.ellipse((mx - 14, my - 14, mx + 14, my + 14), fill=(250, 242, 220), outline=GOLD[0])
    for i in range(12):
        a = math.radians(i * 30)
        d.point((round(mx + math.sin(a) * 11.6), round(my - math.cos(a) * 11.6)), fill=TINTE)
        if i % 3 == 0:
            d.point((round(mx + math.sin(a) * 10.6), round(my - math.cos(a) * 10.6)), fill=TINTE)
    d.ellipse((mx - 14, 43, mx + 14, 63), fill=GOLD[1], outline=GOLD[0])
    d.rectangle((9, 65, 59, 93), fill=(48, 30, 36), outline=HOLZ_TIEF)
    d.line((10, 68, 58, 68), fill=GOLD[1])


def _zeiger(im, d, name):
    mx, my = 15, 15
    minute, stunde = (330, 177.5) if name == "1755" else (0, 180)
    for winkel, lang, dick in ((stunde, 7, 2), (minute, 11, 1)):
        a = math.radians(winkel)
        d.line((mx, my, round(mx + math.sin(a) * lang), round(my - math.cos(a) * lang)), fill=TINTE, width=dick)
    d.point((mx, my), fill=(196, 60, 56))


def _scheibe(im, d, name):
    """Gemalte Figuren: 0 die Wiese, 1 Leiter und Stäbe, 2 einer geht, einer bleibt mit der Laterne."""
    mx, my = 14, 10
    d.ellipse((mx - 12, my - 8, mx + 12, my + 8), fill=(74, 92, 150), outline=GOLD[1])
    d.chord((mx - 11, my - 7, mx + 11, my + 7), 20, 160, fill=(96, 142, 92))
    if name == "0":
        d.ellipse((mx - 7, my - 5, mx - 2, my), fill=(250, 232, 160))
        d.point([(mx + 4, my - 4), (mx + 8, my - 1), (mx + 1, my - 6)], fill=(236, 244, 255))
        d.arc((mx - 4, my + 1, mx + 14, my + 12), 200, 320, fill=(150, 196, 112))
    elif name == "1":
        for dx in (1, 4):  # Leiter
            d.line((mx + dx, my - 6, mx + dx - 3, my + 6), fill=(214, 160, 108))
        for y in (-3, 0, 3):
            d.line((mx + 1 - (y + 6) // 4, my + y, mx + 4 - (y + 6) // 4, my + y), fill=(214, 160, 108))
        d.ellipse((mx - 1, my - 8, mx + 7, my - 3), fill=(226, 182, 126))  # der Marmorierte oben
        d.line((mx + 1, my - 8, mx + 4, my - 8), fill=CREME)
        d.point((mx + 5, my - 6), fill=TINTE)
        d.ellipse((mx - 7, my, mx - 2, my + 6), fill=(176, 176, 192))  # der Kleine hält die Leiter
        d.line((mx - 7, my + 5, mx - 10, my + 1), fill=(206, 206, 216), width=2)
        d.point((mx - 3, my + 2), fill=TINTE)
        for dx in (-9, -7, -5):
            d.line((mx + dx, my - 4, mx + dx, my - 2), fill=GOLD[2])
    else:
        d.line([(mx - 2, my + 6), (mx + 4, my + 3), (mx + 10, my)], fill=(214, 184, 130), width=2)  # der Weg
        d.ellipse((mx + 3, my - 3, mx + 9, my + 2), fill=(226, 182, 126))  # er geht
        d.polygon([(mx + 5, my - 3), (mx + 7, my - 7), (mx + 9, my - 3)], fill=(96, 116, 200))
        d.ellipse((mx - 8, my - 2, mx - 3, my + 6), fill=(176, 176, 192))  # er bleibt, sehr gerade
        d.line((mx - 8, my + 5, mx - 10, my), fill=(206, 206, 216), width=2)
        d.point((mx - 4, my), fill=TINTE)
        d.rectangle((mx - 1, my + 1, mx + 1, my + 4), fill=(255, 222, 130), outline=(70, 56, 60))


def _pendel(im, d, name):
    winkel = math.radians({"schief": 26, "hoch": 62, "links": -30, "mitte": 0, "rechts": 30}[name])
    x, y = 20 + math.sin(winkel) * 19, math.cos(winkel) * 19
    d.line((20, 0, x, y), fill=GOLD[1])
    d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=GOLD[2], outline=GOLD[0])
    d.point((round(x) - 1, round(y) - 1), fill=GOLD[3])
    if name == "hoch":  # zwei Striche darunter: es wird gehoben
        d.line((x - 2, y + 7, x - 2, y + 9), fill=GOLD[3])
        d.line((x + 2, y + 7, x + 2, y + 9), fill=GOLD[3])


def _haken(im, d, name):
    d.line((2, 0, 2, 2), fill=GOLD[2])
    d.point((3, 2), fill=GOLD[2])
    if name != "leer":
        ende = 3 + 19 - TOENE.index(name)
        d.rectangle((1, 3, 3, ende), fill=GOLD[1], outline=GOLD[0])
        d.line((2, 4, 2, ende - 1), fill=GOLD[3])


def _heft(im, d, name):
    d.rectangle((1, 4, 12, 9), fill=(92, 58, 92), outline=(30, 20, 34))
    d.line((2, 8, 11, 8), fill=CREME)
    d.line((3, 5, 3, 7), fill=(150, 104, 150))
    d.rectangle((6, 5, 9, 6), fill=CREME)


def _heft_glut(im, d, name):
    if name == "glaenzt":
        for x, y, r in ((1, 2, 1), (12, 1, 1), (8, 3, 0)):
            funkel(d, x, y, (255, 244, 180), r)


def _uhr_kasten(im, d, name):
    if name == "offen":  # das Türl steht nach links offen
        d.polygon([(20, 2), (1, 8), (1, 39), (20, 32)], fill=HOLZ, outline=HOLZ_TIEF)
        d.polygon([(17, 7), (4, 11), (4, 34), (17, 28)], fill=(126, 156, 172), outline=HOLZ_TIEF)
        d.line((6, 22, 13, 12), fill=(196, 220, 230))
        d.line((6, 27, 15, 14), fill=(164, 194, 208))
    else:  # zu: durchs Glas sieht man die Haken
        d.rectangle((20, 2, 71, 32), outline=HOLZ, width=3)
        d.rectangle((20, 2, 71, 32), outline=HOLZ_TIEF)
        d.line((21, 3, 70, 3), fill=HOLZ_HELL)
        d.line((27, 24, 40, 8), fill=(196, 220, 230, 150))
        d.line((30, 28, 48, 7), fill=(164, 194, 208, 130))
        d.ellipse((66, 15, 68, 18), fill=GOLD[2])


def _bild(im, d, name):
    rahmen = neu(36, 30)
    ahnenbild(rahmen, 18, 14)
    if name == "schief":
        rahmen = rahmen.rotate(9, resample=Image.Resampling.NEAREST, center=(18, 14))
    else:
        ImageDraw.Draw(rahmen).point((18, 0), fill=GOLD[0])
    im.alpha_composite(rahmen)


def _stiege(im, d, name):
    stufen(im, 0, 96)


def _stiegenlicht(im, d, name):
    if name != "an":
        return
    d.polygon([(104, 0), (104, 96), (20, 96), (76, 0)], fill=(255, 220, 140, 70))
    d.polygon([(104, 0), (104, 60), (52, 50), (88, 0)], fill=(255, 236, 170, 76))
    d.ellipse((78, 0, 104, 14), fill=(255, 244, 196, 150))


def _spuren(im, d, name):
    """Kleine runde Patschen im Staub: zum Fenster, in den Keller und auf die Stiege. 520 breit."""
    wege = [((34, 5), (226, 9), 17), ((236, 6), (392, 10), 13), ((446, 9), (505, 5), 6)]
    schub = 0 if name == "1" else 6
    for nr, ((x0, y0), (x1, y1), n) in enumerate(wege):
        for i in range(n):
            x = x0 + (x1 - x0) * i / (n - 1) + schub
            y = y0 + (y1 - y0) * i / (n - 1) + (i % 2) * 4 + (int(rausch(i, nr, 4) * 3) - 1 if name == "2" else 0)
            d.rounded_rectangle((x, y, x + 6, y + 2), 1, fill=(112, 74, 62))
            d.line((x - 3, y + 1, x - 1, y + 1), fill=(150, 112, 94))
    if name == "2":  # der Staub wandert: ein paar Fahnen
        for x, y in ((80, 3), (190, 2), (300, 1), (410, 3), (490, 0)):
            d.line([(x, y + 2), (x + 8, y), (x + 16, y + 2), (x + 22, y + 1)], fill=(226, 206, 190))


def dinge():
    return {
        "spalt": zustaende(28, 20, _spalt, ("offen",), _spalt_glut),
        "fenster-vorzimmer": zustaende(44, 56, _fenster, ("zu", "mai"), _fenster_glut),
        "kaefer": zustaende(16, 14, _kaefer, ("schlaeft", "wach", "fliegt1", "fliegt2")),
        "tuer-kueche": zustaende(40, 100, _tuer_kueche, ("offen", "zu")),
        "spiegel": zustaende(30, 64, _spiegel, ("leer", "muffin", "brownie", "finster")),
        "kellertuer": zustaende(46, 106, _kellertuer, ("zu", "offen")),
        "maentel": zustaende(56, 66, _maentel, ("zu", "offen", "winkt")),
        "uhr": zustaende(68, 104, _uhr, ("steht",)),
        "bild": zustaende(36, 30, _bild, ("gerade", "schief")),
        "stiege": zustaende(104, 96, _stiege, ("da",)),
        "stiegenlicht": zustaende(104, 96, _stiegenlicht, ("aus", "an")),
        "spuren": zustaende(520, 16, _spuren, ("1", "2")),
        "zeiger": zustaende(30, 30, _zeiger, ("1755", "1800")),
        "scheibe": zustaende(28, 20, _scheibe, ("0", "1", "2")),
        "pendel": zustaende(40, 26, _pendel, ("schief", "hoch", "links", "mitte", "rechts")),
        "haken": zustaende(6, 30, _haken, ("leer", *TOENE)),
        "heft": zustaende(14, 10, _heft, ("liegt", "glaenzt"), _heft_glut),
        "uhr-kasten": zustaende(72, 40, _uhr_kasten, ("offen", "zu")),
        "stab": {t: liegender_stab(t) for t in ("c", "d", "e")},
    }

