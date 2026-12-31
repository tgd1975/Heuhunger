"""Küche, Vorzimmer und Stiege."""
import math
import random
from PIL import ImageDraw
from mittel import (B, CREME, GOLD, H, TINTE, TOENE, beleuchte, blase, dunkler, klangstab, leiste, misch, neu, note,
                    rausch, schatten, schreibe, setze, umrande, verlauf)
from leute import frau_masche, gugelhupf_vorne, held

HOLZ, HOLZ_HELL, HOLZ_TIEF = (150, 98, 62), (196, 140, 92), (94, 58, 42)
WARM, KALT = (1.0, 0.72, 0.38), (0.62, 0.86, 1.1)


def flocke(d, x, y, art=0, farbe=(244, 250, 255)):
    """Schneeflocke in drei Größen."""
    d.point((x, y), fill=farbe)
    if art:
        d.point([(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], fill=farbe)
    if art > 1:
        d.point([(x - 2, y - 2), (x + 2, y - 2), (x - 2, y + 2), (x + 2, y + 2), (x - 3, y), (x + 3, y), (x, y - 3), (x, y + 3)], fill=farbe)


def flocken(im, kasten, anzahl, saat, farbe=(236, 244, 255)):
    """Stehender Schnee: jede Flocke hat ihren Platz und hält Abstand."""
    r = random.Random(saat)
    d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = kasten
    da = []
    for _ in range(anzahl * 12):
        x, y = r.randrange(x0, x1), r.randrange(y0, y1)
        if len(da) >= anzahl or any(abs(x - a) + abs(y - b) < 9 for a, b in da):
            continue
        da.append((x, y))
        flocke(d, x, y, r.choice((0, 1, 1, 2)), farbe)


def fenster(im, x, y, b, h, saat=4):
    d = ImageDraw.Draw(im)
    d.rectangle((x - 3, y - 3, x + b + 3, y + h + 3), fill=(232, 224, 208), outline=(150, 136, 124))
    im.alpha_composite(verlauf(b, h, (34, 44, 92), (74, 92, 150)), (x, y))
    flocken(im, (x + 2, y + 2, x + b - 2, y + h - 2), b * h // 90, saat)
    d.rectangle((x + b // 2 - 1, y, x + b // 2 + 1, y + h), fill=(232, 224, 208))
    d.rectangle((x - 5, y + h + 3, x + b + 5, y + h + 6), fill=(240, 232, 216), outline=(150, 136, 124))


# --- Küche -----------------------------------------------------------------------------

def oma_gross():
    """Dieselbe Oma wie in Saustall!, nur näher: von hinten schräg, die Hand am Kühlschrank."""
    im = neu(80, 124)
    d = ImageDraw.Draw(im)
    rock, rockh, rockt = (96, 118, 104), (128, 150, 132), (56, 74, 66)
    jacke, jackeh, jacket = (150, 84, 130), (186, 116, 164), (96, 50, 86)
    haut, hautt = (240, 196, 168), (170, 114, 92)
    grau, grauh, graut = (196, 194, 204), (232, 230, 238), (128, 124, 144)
    for x in (22, 36):  # Strümpfe und Patschen
        d.rectangle((x, 104, x + 8, 118), fill=(206, 170, 150), outline=(140, 104, 96))
        d.rounded_rectangle((x - 2, 115, x + 14, 122), 3, fill=(188, 76, 66), outline=(118, 42, 42))
        d.line((x + 1, 116, x + 8, 116), fill=(232, 128, 108))
        d.ellipse((x + 9, 113, x + 13, 117), fill=(250, 240, 228), outline=(190, 170, 160))
    d.polygon([(19, 58), (45, 58), (52, 106), (12, 106)], fill=rock, outline=rockt)
    for x in (22, 29, 36, 42):
        d.line((x, 62, x + (x - 31) // 3, 104), fill=rockh if x < 34 else rockt)
    d.line((13, 104, 51, 104), fill=rockt)
    d.rounded_rectangle((15, 30, 47, 62), 11, fill=jacke, outline=jacket)
    d.line((19, 36, 18, 56), fill=jackeh, width=2)
    for y in range(36, 60, 5):  # Zopfmuster
        d.point([(27, y), (28, y + 1), (29, y), (28, y - 1)], fill=jackeh)
    d.line((20, 60, 44, 60), fill=jacket)
    # Kopf im Profil nach rechts
    d.ellipse((20, 6, 44, 31), fill=haut, outline=hautt)
    d.pieslice((16, 2, 44, 30), 95, 330, fill=grau, outline=graut)
    d.ellipse((9, 2, 23, 16), fill=grau, outline=graut)
    d.line((12, 5, 16, 4), fill=grauh)
    d.line((24, 5, 33, 4), fill=grauh)
    d.line((19, 14, 27, 8), fill=graut)
    d.line((20, 20, 29, 13), fill=graut)
    d.rectangle((44, 18, 46, 21), fill=haut, outline=hautt)
    d.rectangle((36, 14, 43, 20), fill=(206, 232, 246), outline=TINTE)
    d.line((28, 16, 36, 16), fill=TINTE)
    d.rectangle((40, 16, 41, 18), fill=TINTE)
    d.line((37, 26, 42, 25), fill=(160, 70, 80))
    # Arm zum Griff
    d.line(((36, 42), (54, 50), (70, 40)), fill=jacket, width=10, joint="curve")
    d.line(((36, 42), (54, 50), (70, 40)), fill=jacke, width=8, joint="curve")
    d.line(((38, 40), (54, 47), (66, 38)), fill=jackeh)
    d.ellipse((67, 33, 76, 42), fill=haut, outline=hautt)
    d.line((70, 35, 75, 35), fill=hautt)
    return im


def adventkranz(d, x, y):
    """Mitte unten bei x/y"""
    for i, k in enumerate((-15, -6, 5, 14)):
        hoch = (9, 11, 15, 15)[i]
        d.rectangle((x + k - 2, y - 7 - hoch, x + k + 2, y - 6), fill=(196, 52, 56), outline=(120, 28, 44))
        d.line((x + k - 1, y - 6 - hoch, x + k - 1, y - 8), fill=(236, 110, 96))
        d.point((x + k, y - 8 - hoch), fill=TINTE)
        if i < 2:
            fx, fy = x + k, y - 9 - hoch
            d.polygon([(fx, fy - 7), (fx + 2, fy - 2), (fx, fy), (fx - 2, fy - 2)], fill=(255, 190, 70))
            d.line((fx, fy - 4, fx, fy - 1), fill=(255, 246, 200))
    for i in range(130):
        a = rausch(i, 1, 8) * 42 - 21
        b = rausch(i, 2, 8) * 8
        f = ((40, 84, 56), (58, 112, 70), (84, 144, 84))[int(rausch(i, 3, 8) * 3)]
        d.line((x + a, y - b, x + a + rausch(i, 4, 8) * 5 - 2, y - b - 2), fill=f)
    for k in (-18, -9, 1, 9, 18):
        d.ellipse((x + k - 1, y - 5, x + k + 1, y - 3), fill=(222, 66, 58))


def kueche():
    im = neu(B, H, (232, 212, 172, 255))
    d = ImageDraw.Draw(im)
    for y in range(56, 94, 9):
        for x in range(0, B, 9):
            d.rectangle((x, y, x + 7, y + 7), fill=(214, 224, 214) if (x // 9 + y // 9) % 2 else (198, 212, 206))
    fenster(im, 126, 8, 56, 40)
    for x in (4, 60):  # Hängekästchen
        d.rectangle((x, 0, x + 53, 46), fill=(240, 236, 226), outline=(178, 168, 160))
        d.rectangle((x + 5, 4, x + 48, 41), outline=(210, 202, 192))
    for x in range(-6, 250, 50):
        d.rectangle((x, 100, x + 49, 156), fill=(238, 234, 224), outline=(178, 168, 160))
        d.rectangle((x + 5, 106, x + 44, 151), outline=(208, 200, 192))
    d.rectangle((0, 94, 250, 100), fill=(196, 150, 104), outline=(140, 98, 68))
    d.line((0, 95, 250, 95), fill=(228, 186, 138))
    # Herd mit der Zeit
    d.rectangle((168, 100, 210, 156), fill=(214, 216, 222), outline=(132, 132, 146))
    d.rectangle((173, 118, 205, 150), fill=(60, 58, 76), outline=(132, 132, 146))
    d.line((176, 122, 186, 122), fill=(104, 104, 130))
    d.rectangle((178, 104, 200, 113), fill=(34, 26, 38))
    schreibe(im, 180, 106, "17:55", (255, 96, 76))
    # Wasserhahn mit dem Tropfen, der nicht fällt
    d.line(((146, 94), (146, 74), (134, 74), (134, 80)), fill=(120, 126, 142), width=4, joint="curve")
    d.line(((145, 93), (145, 73), (134, 73)), fill=(214, 220, 230))
    d.rectangle((142, 90, 150, 94), fill=(150, 156, 172), outline=(100, 104, 122))
    # Boden
    for r, y in enumerate((157, 163, 171)):
        hoch = (6, 8, 10)[r]
        for i, x in enumerate(range(-20 - r * 9, B, 26 + r * 4)):
            d.rectangle((x, y, x + 26 + r * 4, y + hoch), fill=(178, 154, 134) if (i + r) % 2 else (206, 184, 160))
    d.rectangle((0, 153, B, 157), fill=(120, 96, 88))
    # Kühlschrank, einen halben Finger breit offen
    d.rectangle((250, 14, 319, 156), fill=(222, 230, 234), outline=(132, 146, 160))
    d.line((252, 16, 252, 154), fill=(246, 250, 252))
    d.line((250, 52, 319, 52), fill=(150, 164, 176))
    d.rectangle((250, 54, 253, 154), fill=(255, 255, 236))
    d.rectangle((250, 96, 252, 104), fill=(128, 190, 84))
    d.point([(251, 97), (250, 101)], fill=(196, 232, 130))
    d.rectangle((257, 62, 260, 88), fill=(148, 160, 172), outline=(104, 116, 132))
    for x, y, f in ((276, 70, (244, 206, 110)), (292, 78, (236, 150, 140))):
        d.rectangle((x, y, x + 13, y + 11), fill=f)
        d.line((x + 2, y + 4, x + 10, y + 4), fill=dunkler(f, 0.7))
        d.line((x + 2, y + 7, x + 8, y + 7), fill=dunkler(f, 0.7))
    schatten(im, 218, 157, 60, 90)
    im.alpha_composite(oma_gross(), (184, 35))
    raum = [(40, 72, 130, WARM, 0.75), (208, 40, 130, (1, 0.86, 0.7), 0.4)]
    front = beleuchte(im, (0.5, 0.46, 0.62), raum).crop((254, 0, B, 157))
    im = beleuchte(im, (0.5, 0.46, 0.62), [*raum, (246, 112, 84, KALT, 0.9, 1.2)])
    im.paste(front, (254, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((251, 68, 260, 77), fill=(232, 184, 164), outline=(140, 92, 86))  # die Hand am Griff
    d.line((254, 70, 259, 70), fill=(170, 114, 100))
    # Tisch vorne
    d.rectangle((0, 106, 118, 113), fill=(176, 112, 66), outline=(88, 50, 40))
    d.line((0, 107, 118, 107), fill=(236, 172, 104))
    for x in (100,):
        d.polygon([(x, 114), (x + 11, 114), (x + 8, 176), (x + 3, 176)], fill=(132, 80, 54), outline=(74, 42, 38))
        d.line((x + 3, 116, x + 4, 172), fill=(178, 116, 72))
    adventkranz(d, 46, 106)
    for x in (78, 86):
        d.ellipse((x, 99, x + 7, 106), fill=(184, 128, 76), outline=(92, 56, 36))
        d.line((x + 3, 100, x + 3, 105), fill=(122, 80, 48))
    # blaues Papier, eine Ecke fehlt
    papier = [(60, 105), (99, 105), (99, 122), (92, 119), (88, 127), (80, 121), (74, 134), (60, 134)]
    d.polygon(papier, fill=(70, 84, 176), outline=(36, 40, 98))
    for x, y in ((65, 112), (76, 116), (88, 111), (67, 126), (95, 115)):
        d.point([(x, y), (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], fill=(255, 220, 100))
    d.polygon([(134, 80), (136, 85), (134, 88), (132, 85)], fill=(160, 214, 248), outline=(74, 120, 176))
    d.point((133, 84), fill=(255, 255, 255))
    d.line((250, 54, 250, 154), fill=(226, 246, 255))
    setze(im, held("muffin"), 42, 174, schattig=40)
    setze(im, held("brownie", "maennchen"), 138, 176, schattig=26)
    return im


# --- Vorzimmer -------------------------------------------------------------------------

def standuhr(im, x, boden, haengt=(), bild=0, offen=True):
    """Der Uhrkasten, 60 breit. haengt: welche Stäbe da sind."""
    d = ImageDraw.Draw(im)
    oben = boden - 102
    d.polygon([(x - 2, oben + 8), (x + 30, oben), (x + 62, oben + 8)], fill=HOLZ, outline=HOLZ_TIEF)
    d.line((x + 6, oben + 6, x + 30, oben + 1), fill=HOLZ_HELL)
    d.rectangle((x, oben + 8, x + 60, boden), fill=HOLZ, outline=HOLZ_TIEF)
    d.line((x + 1, oben + 9, x + 1, boden - 1), fill=HOLZ_HELL)
    d.line((x + 2, oben + 9, x + 58, oben + 9), fill=HOLZ_HELL)
    d.rectangle((x - 3, boden - 6, x + 63, boden), fill=HOLZ, outline=HOLZ_TIEF)
    d.line((x - 2, boden - 5, x + 62, boden - 5), fill=HOLZ_HELL)
    # Zifferblatt: fünf vor sechs
    mx, my = x + 30, oben + 26
    d.ellipse((mx - 16, my - 16, mx + 16, my + 16), fill=GOLD[1], outline=GOLD[0])
    d.ellipse((mx - 14, my - 14, mx + 14, my + 14), fill=(250, 242, 220), outline=GOLD[0])
    for i in range(12):
        a = math.radians(i * 30)
        px, py = mx + math.sin(a) * 11.6, my - math.cos(a) * 11.6
        d.point((round(px), round(py)), fill=TINTE)
        if i % 3 == 0:
            d.point((round(mx + math.sin(a) * 10.6), round(my - math.cos(a) * 10.6)), fill=TINTE)
    minute, stunde = math.radians(55 * 6), math.radians(180 - 2.5)
    d.line((mx, my, round(mx + math.sin(minute) * 11), round(my - math.cos(minute) * 11)), fill=TINTE)
    d.line((mx, my, round(mx + math.sin(stunde) * 7), round(my - math.cos(stunde) * 7)), fill=TINTE, width=2)
    d.point((mx, my), fill=(196, 60, 56))
    # Scheibe mit den gemalten Figuren
    sy = oben + 53
    d.ellipse((mx - 13, sy - 9, mx + 13, sy + 9), fill=(74, 92, 150), outline=GOLD[1])
    d.chord((mx - 12, sy - 8, mx + 12, sy + 8), 20, 160, fill=(96, 142, 92))
    if bild:
        d.line((mx + 2, sy - 6, mx - 1, sy + 6), fill=HOLZ_HELL)
        d.line((mx + 5, sy - 6, mx + 2, sy + 6), fill=HOLZ_HELL)
        d.ellipse((mx, sy - 7, mx + 7, sy - 3), fill=(226, 182, 126))
        d.ellipse((mx - 7, sy + 1, mx - 3, sy + 7), fill=(160, 160, 178))
    else:
        d.ellipse((mx - 6, sy, mx + 6, sy + 6), fill=(176, 92, 46))
        d.rectangle((mx - 5, sy, mx + 4, sy + 1), fill=(246, 240, 230))
    # Kasten mit acht Haken
    ky = oben + 65
    d.rectangle((x + 5, ky, x + 55, boden - 9), fill=(48, 30, 36), outline=HOLZ_TIEF)
    d.line((x + 6, ky + 3, x + 54, ky + 3), fill=GOLD[1])
    d.line((mx + 1, ky + 3, mx + 9, boden - 18), fill=GOLD[1])
    d.ellipse((mx + 5, boden - 21, mx + 13, boden - 13), fill=GOLD[2], outline=GOLD[0])
    d.point((mx + 8, boden - 18), fill=GOLD[3])
    for i in range(8):
        hx = x + 9 + i * 6
        d.line((hx, ky + 4, hx, ky + 6), fill=GOLD[2])
        d.point((hx + 1, ky + 6), fill=GOLD[2])
        if i in haengt:
            d.rectangle((hx - 1, ky + 7, hx + 1, ky + 29 - i * 2), fill=GOLD[1], outline=GOLD[0])
            d.line((hx, ky + 8, hx, ky + 28 - i * 2), fill=GOLD[3])
    if offen:  # die Kastentür steht nach links offen
        d.polygon([(x + 4, ky - 1), (x - 15, ky + 5), (x - 15, boden - 1), (x + 4, boden - 8)], fill=HOLZ, outline=HOLZ_TIEF)
        d.polygon([(x + 1, ky + 4), (x - 12, ky + 8), (x - 12, boden - 6), (x + 1, boden - 12)], fill=(126, 156, 172), outline=HOLZ_TIEF)
        d.line((x - 10, ky + 18, x - 3, ky + 9), fill=(196, 220, 230))
        d.line((x - 10, ky + 23, x - 1, ky + 11), fill=(164, 194, 208))


def ahnenbild(im, x, y):
    """Das Bild vom Gugelhupf im ovalen Rahmen, x/y ist die Mitte."""
    d = ImageDraw.Draw(im)
    d.ellipse((x - 17, y - 14, x + 17, y + 14), fill=GOLD[1], outline=GOLD[0])
    d.arc((x - 16, y - 13, x + 16, y + 13), 170, 290, fill=GOLD[3])
    d.ellipse((x - 14, y - 11, x + 14, y + 11), fill=(76, 58, 72), outline=GOLD[0])
    d.ellipse((x - 11, y - 9, x + 8, y + 6), fill=(98, 76, 88))
    kopf = gugelhupf_vorne()
    for ky in range(kopf.height):  # auf das Oval zuschneiden
        for kx in range(kopf.width):
            if ((kx - 15) / 14) ** 2 + ((ky - 11) / 11) ** 2 > 1:
                kopf.putpixel((kx, ky), (0, 0, 0, 0))
    im.alpha_composite(kopf, (x - 15, y - 11))


def patschenspur(im, punkte):
    d = ImageDraw.Draw(im)
    for i, (x, y) in enumerate(punkte):
        s = i % 2 * 4
        d.rounded_rectangle((x, y + s, x + 6, y + s + 2), 1, fill=(112, 74, 62))
        d.line((x - 3, y + s + 1, x - 1, y + s + 1), fill=(150, 112, 94))


def stufen(im, x, boden, b, h, namen=True, bis=8):
    """Acht Stufen nach rechts hinauf, in jede ist ein Buchstabe geritzt."""
    d = ImageDraw.Draw(im)
    for i in range(bis):
        sx, sy = x + i * b, boden - (i + 1) * h
        d.rectangle((sx, sy, B, boden), fill=misch(HOLZ, (60, 36, 40), 0.18 + i * 0.02))
        d.rectangle((sx, sy, B, sy + 2), fill=HOLZ_HELL)
        d.line((sx, sy + 3, B, sy + 3), fill=HOLZ_TIEF)
        d.line((sx, sy + 3, sx, sy + h), fill=HOLZ_TIEF)
    for i in range(bis):
        sx, sy = x + i * b, boden - (i + 1) * h
        if namen:
            schreibe(im, sx + b // 2, sy + 5, TOENE[i], (232, 190, 130), mitte=True)


def tapete(grund, muster, bis):
    im = neu(B, H, grund + (255,))
    d = ImageDraw.Draw(im)
    for x in range(0, B, 20):
        d.rectangle((x, 0, x + 9, bis), fill=misch(grund, (255, 255, 255), 0.12))
        for y in range(8 + (x // 20 % 2) * 11, bis - 30, 22):
            d.point([(x + 5, y - 2), (x + 7, y), (x + 5, y + 2), (x + 3, y), (x + 5, y)], fill=muster)
    return im


def vorzimmer():
    boden = 130
    im = tapete((186, 160, 150), (150, 92, 96), 110)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 100, B, boden - 4), fill=(168, 122, 88))
    d.line((0, 99, B, 99), fill=(220, 176, 130))
    for x in range(0, B, 18):
        d.rectangle((x + 2, 104, x + 15, boden - 7), outline=(136, 94, 68))
    d.rectangle((0, boden - 4, B, 180), fill=(168, 122, 92))
    for y in range(boden, 180, 6):
        d.line((0, y, B, y), fill=(146, 102, 78))
    # Kellertür
    d.rectangle((8, 26, 50, boden - 4), fill=(236, 226, 206), outline=(140, 120, 108))
    d.rectangle((12, 30, 46, boden - 4), fill=(86, 118, 104), outline=(48, 72, 66))
    for y in (35, 80):
        d.rectangle((17, y, 41, y + 38), outline=(58, 84, 76))
        d.line((18, y + 1, 40, y + 1), fill=(124, 156, 138))
    d.ellipse((40, 75, 44, 79), fill=GOLD[2], outline=GOLD[0])
    schreibe(im, 29, 17, "KELLER", (96, 60, 60), mitte=True)
    # Mäntel
    for x, f in ((66, (150, 70, 70)), (84, (74, 96, 142))):
        d.rectangle((x + 7, 38, x + 9, 43), fill=GOLD[1])
        d.polygon([(x + 4, 43), (x + 13, 43), (x + 17, 56), (x + 15, 98), (x + 1, 98), (x - 1, 56)], fill=f, outline=dunkler(f, 0.6))
        d.line((x + 8, 45, x + 8, 97), fill=dunkler(f, 0.7))
        d.line((x + 2, 54, x + 3, 94), fill=misch(f, (255, 255, 255), 0.2))
    stufen(im, 216, boden + 4, 13, 14)
    ahnenbild(im, 156, 14)
    standuhr(im, 126, boden)
    staub = neu(B, H)
    ImageDraw.Draw(staub).rounded_rectangle((20, boden + 1, 214, boden + 13), 6, fill=(226, 206, 190, 120))
    im.alpha_composite(staub)
    patschenspur(im, [(26 + i * 11, boden + 4) for i in range(17)])
    im = beleuchte(im, (0.56, 0.5, 0.66), [(156, 30, 150, (1, 0.8, 0.5), 0.62), (214, 128, 46, (1, 0.8, 0.36), 0.8)])
    for i, (x, y, dreh) in enumerate(((204, 132, 78), (200, 139, 90), (222, 118, 96))):
        stab = klangstab(TOENE[i], 24 - i * 3).rotate(dreh, expand=True)
        im.alpha_composite(stab, (x - 6, y - 5))
    for x, y in ((204, 116), (222, 106), (238, 100)):
        note(im, x, y)
    setze(im, held("muffin"), 78, boden + 19, schattig=38)
    setze(im, held("brownie", "schnuppern"), 176, boden + 19, schattig=36)
    leiste(im, {0, 1, 2}, "", "", {1})
    return im


# --- Stiege ----------------------------------------------------------------------------

def netz(im, mx, my, weit, farbe=(226, 226, 240)):
    d = ImageDraw.Draw(im)
    strahlen = [i * math.pi / 7 + 0.12 for i in range(14)]
    laenge = [weit * (0.86 + 0.3 * rausch(i, 5, 2)) for i in range(14)]
    for a, l in zip(strahlen, laenge):
        d.line((mx, my, mx + math.cos(a) * l, my + math.sin(a) * l * 0.92), fill=farbe)
    for k in range(1, 8):
        for i in range(14):
            j = (i + 1) % 14
            p = [(mx + math.cos(strahlen[n]) * laenge[n] * k / 8.4, my + math.sin(strahlen[n]) * laenge[n] * 0.92 * k / 8.4) for n in (i, j)]
            mitte = ((p[0][0] + p[1][0]) / 2 * 0.95 + mx * 0.05, (p[0][1] + p[1][1]) / 2 * 0.95 + my * 0.05)
            d.line((p[0], mitte, p[1]), fill=misch(farbe, (120, 110, 150), 0.25))


def stiege():
    im = tapete((150, 134, 160), (112, 84, 130), 190)
    d = ImageDraw.Draw(im)
    for i, (x, y) in enumerate(((22, 40), (66, 24))):  # Bilder an der Wand
        d.rectangle((x, y, x + 26, y + 22), fill=GOLD[1], outline=GOLD[0])
        d.rectangle((x + 3, y + 3, x + 23, y + 19), fill=((116, 156, 170), (196, 150, 120))[i])
        d.polygon([(x + 4, y + 18), (x + 11, y + 8), (x + 20, y + 18)], fill=((84, 120, 110), (150, 96, 84))[i])
    stufen(im, 28, 152, 34, 13)
    # Dachbodentür oben
    d.rectangle((286, 2, 319, 47), fill=(116, 78, 60), outline=(66, 40, 38))
    for x in (297, 308):
        d.line((x, 3, x, 46), fill=(84, 54, 46))
    d.ellipse((289, 24, 292, 27), fill=GOLD[2], outline=GOLD[0])
    d.rectangle((286, 46, 319, 47), fill=(180, 214, 240))
    im = beleuchte(im, (0.5, 0.44, 0.66), [(222, 26, 120, (1, 0.78, 0.44), 0.85), (302, 48, 54, KALT, 0.5)])
    netz(im, 232, 30, 58)
    d = ImageDraw.Draw(im)
    d.line((222, 0, 222, 8), fill=(70, 50, 60))  # Lampion
    d.ellipse((214, 7, 230, 21), fill=(255, 210, 110), outline=(170, 96, 56))
    for x in (218, 222, 226):
        d.line((x, 8, x, 20), fill=(236, 170, 80))
    im.alpha_composite(frau_masche(), (222, 22))
    setze(im, held("muffin"), 154, 152 - 4 * 13, schattig=36)
    text = ["KLEINE TISCHERL.", "WARMES LICHT.", "UND WER SICH HINSETZT,", "BLEIBT SITZEN."]
    blase(im, 100, 14, text, (220, 38))
    leiste(im, {0, 1, 2, 3, 4, 5, 6}, "CAF", "", {3})
    return im
