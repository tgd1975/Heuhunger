"""Häuschen, Heuziele, Gefahren und die Köpfe für die Anzeige."""
from PIL import Image, ImageDraw
from figuren import draw, h as rausch
from stift import FARBEN as F, HEU_FRISCH, LEER, dunkler, heuhaufen, lade_muster, neu, rand, umrande

WAND, WAND_TIEF, DACH, DACH_TIEF, STRICH = (240, 232, 216), (208, 196, 176), (252, 247, 236), (196, 182, 164), (122, 106, 100)


def haus(nur_vorne):
    """Weißes Häuschen. Vorderwand mit offener Tür, hinten dunkles Inneres mit Einstreu."""
    im = neu(56, 44)
    d = ImageDraw.Draw(im)
    d.rectangle((4, 9, 51, 43), fill=WAND, outline=STRICH)
    d.rectangle((46, 10, 50, 43), fill=WAND_TIEF)
    d.line((5, 43, 50, 43), fill=WAND_TIEF)
    for y in (18, 27, 36):  # feine Bretterfugen
        d.line((5, y, 45, y), fill=(226, 216, 198))
    d.polygon([(0, 8), (5, 0), (50, 0), (55, 8)], fill=DACH, outline=STRICH)
    d.line((6, 1, 49, 1), fill=(255, 255, 255))
    d.rectangle((1, 7, 54, 8), fill=DACH_TIEF)
    d.line((0, 9, 55, 9), fill=STRICH)
    d.line((5, 10, 50, 10), fill=(214, 202, 182))
    d.ellipse((6, 14, 14, 22), fill=(84, 70, 74), outline=DACH_TIEF)  # rundes Fenster
    d.line((10, 14, 10, 22), fill=DACH_TIEF)
    d.line((6, 18, 14, 18), fill=DACH_TIEF)
    innen = LEER if nur_vorne else (92, 68, 60)
    d.pieslice((16, 14, 40, 38), 180, 360, fill=STRICH)
    d.rectangle((16, 26, 40, 43), fill=STRICH)
    d.pieslice((17, 15, 39, 37), 180, 360, fill=innen)
    d.rectangle((17, 26, 39, 43), fill=innen)
    if not nur_vorne:
        d.rectangle((17, 40, 39, 43), fill=(176, 134, 86))
        for x in range(17, 40):
            if rausch(x, 1, 3) > 0.4:
                d.point((x, 40), fill=(214, 172, 116))
            if rausch(x, 2, 3) > 0.6:
                d.point((x, 41), fill=(206, 164, 108))
    return im


def ziel_heu():
    im = heuhaufen(48, 32, HEU_FRISCH, 12, 1.3, 0.75)
    d = ImageDraw.Draw(im)
    for x, y in ((14, 14), (31, 11), (23, 23), (38, 23)):  # Blüten im frischen Heu
        d.point([(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], fill=F["W"])
        d.point((x, y), fill=F["Y"])
    for x, y in ((22, 7), (9, 22), (30, 19)):
        d.point((x, y), fill=(236, 250, 180))
    return im


def heusack():
    im = neu(56, 64)
    d = ImageDraw.Draw(im)
    papier, hell, tief, strich = (198, 156, 108), (226, 188, 140), (164, 122, 82), (96, 64, 46)
    d.polygon([(8, 6), (47, 6), (51, 30), (50, 62), (5, 62), (4, 30)], fill=papier, outline=strich)
    d.polygon([(9, 7), (15, 7), (11, 30), (12, 61), (6, 61), (5, 30)], fill=hell)
    d.polygon([(41, 7), (46, 7), (50, 30), (49, 61), (43, 61), (44, 30)], fill=tief)
    d.polygon([(8, 6), (10, 1), (45, 1), (47, 6)], fill=hell, outline=strich)  # umgeschlagener Rand
    d.line((9, 8, 46, 8), fill=tief)
    for x in range(12, 45, 5):
        d.line((x, 3, x + 2, 3), fill=strich)
    d.line((17, 12, 15, 24), fill=tief)
    d.line((37, 11, 39, 20), fill=hell)
    d.rectangle((20, 13, 36, 21), fill=(150, 184, 96), outline=(86, 122, 60))  # Etikett: Grashalme
    for x, y in ((24, 16), (28, 15), (32, 16)):
        d.line((28, 19, x, y), fill=(232, 244, 190))
    d.ellipse((13, 27, 43, 56), fill=strich)
    d.ellipse((15, 29, 41, 56), fill=(58, 42, 40))
    for x, y in ((13, 34), (17, 28), (28, 26), (38, 29), (43, 37)):  # gerissener Rand
        d.polygon([(x - 2, y), (x + 2, y), (28 + (x - 28) * 0.72, y + 5)], fill=hell)
    im.alpha_composite(heuhaufen(30, 25, HEU_FRISCH, 5, 1.4, 0.7), (13, 33))
    im.alpha_composite(heuhaufen(48, 10, HEU_FRISCH, 7, 1.4, 0.8), (4, 54))
    return im


def fuss():
    """Riesiger Fuß von oben: Hosenbein, Ringelsocke, Zehen nach rechts."""
    im = neu(60, 130)
    d = ImageDraw.Draw(im)
    bein = Image.new("L", im.size)
    m = ImageDraw.Draw(bein)
    m.polygon([(8, 60), (35, 60), (35, 98), (40, 104), (50, 108), (57, 113), (59, 119), (58, 125), (54, 129), (6, 129), (2, 125), (2, 116), (7, 104)], fill=255)
    menge = {(x, y) for y in range(130) for x in range(60) if bein.getpixel((x, y))}
    ringel = [(224, 78, 66), (250, 222, 160), (64, 158, 160), (250, 222, 160)]
    for x, y in sorted(menge):
        ferse, spitze = x + (129 - y) < 16 and y > 104, x > 47
        streifen = (y - 60) // 6 if y < 98 else (y + max(0, x - 30) * 2 // 3 - 60) // 6
        farbe = (240, 176, 62) if ferse or spitze else ringel[streifen % 4]
        if (x + 4, y) not in menge or y > 124:
            farbe = dunkler(farbe, 0.78)
        elif (x - 3, y) not in menge:
            farbe = tuple(min(255, int(v * 1.12) + 6) for v in farbe)
        if rand(menge, x, y):
            farbe = (74, 40, 50)
        im.putpixel((x, y), tuple(farbe[:3]) + (255,))
    jeans, hell, tief, strich = (74, 92, 142), (104, 124, 174), (56, 70, 114), (34, 40, 74)
    d.polygon([(1, 0), (42, 0), (39, 66), (4, 66)], fill=jeans, outline=strich)
    d.polygon([(3, 0), (8, 0), (10, 58), (6, 58)], fill=hell)
    d.polygon([(34, 0), (41, 0), (38, 58), (33, 58)], fill=tief)
    d.line((22, 0, 20, 57), fill=tief)
    d.rectangle((3, 58, 40, 67), fill=hell, outline=strich)
    d.line((5, 60, 38, 60), fill=(206, 176, 104))
    d.line((4, 66, 39, 66), fill=tief)
    return im


def vogel():
    """Greifvogel im Anflug, von vorne unten: breite Schwingen mit gefingerten Spitzen."""
    im = neu(72, 36)
    d = ImageDraw.Draw(im)
    braun, tief, hell, creme = (122, 82, 56), (84, 54, 44), (170, 122, 80), (232, 206, 166)

    def beide(punkte):
        """Dieselben Punkte rechts und links der Mitte."""
        return [(36 + x, y) for x, y in punkte], [(35 - x, y) for x, y in punkte]

    for p in beide([(3, 12), (12, 6), (24, 3), (33, 2), (35, 5), (31, 8), (34, 10), (29, 12), (31, 15), (25, 16), (26, 19), (18, 19), (12, 22), (4, 23)]):
        d.polygon(p, fill=braun)
    for p in beide([(4, 13), (12, 8), (24, 5), (27, 6), (22, 9), (12, 12), (4, 17)]):
        d.polygon(p, fill=hell)
    for p in beide([(5, 18), (12, 14), (22, 11), (27, 12), (18, 16), (6, 21)]):
        d.polygon(p, fill=creme)
    for x, y in ((8, 20), (12, 18), (16, 17), (20, 15), (24, 14)):
        for p in beide([(x, y), (x + 1, y - 3)]):
            d.line(p, fill=tief)
    for p in (*beide([(26, 8), (32, 6)]), *beide([(25, 11), (31, 10)])):
        d.line(p, fill=tief)
    d.polygon([(29, 24), (42, 24), (45, 35), (26, 35)], fill=braun)  # Schwanz
    for x in (29, 33, 38, 42):
        d.line((x, 28, x, 34), fill=tief)
    d.ellipse((28, 9, 43, 30), fill=creme)
    for x, y in ((32, 18), (36, 17), (39, 19), (34, 21), (37, 22), (33, 25), (38, 26), (35, 27)):
        d.line((x, y, x, y + 1), fill=braun)
    im = umrande(im, 0.5)
    d = ImageDraw.Draw(im)
    for p in beide([(1, 28), (4, 28), (5, 32), (2, 32)]):  # Krallen
        d.polygon(p, fill=(240, 182, 60))
    for p in beide([(5, 33), (3, 33), (1, 33)]):
        d.point(p, fill=F["K"])
    d.ellipse((29, 1, 42, 14), fill=braun, outline=(54, 34, 34))  # Kopf
    d.line((31, 5, 34, 7), fill=(54, 34, 34))
    d.line((40, 5, 37, 7), fill=(54, 34, 34))
    d.rectangle((32, 7, 33, 8), fill=F["Y"])
    d.rectangle((38, 7, 39, 8), fill=F["Y"])
    d.point([(33, 8), (38, 8)], fill=F["K"])
    d.polygon([(34, 9), (37, 9), (36, 13), (35, 13)], fill=(240, 182, 60))
    d.line((35, 13, 36, 13), fill=F["K"])
    return im


def vogel_schatten():
    im = neu(72, 18)
    form = vogel().getchannel("A").resize((72, 18), Image.Resampling.NEAREST)
    menge = {(x, y) for y in range(18) for x in range(72) if form.getpixel((x, y))}
    for p in menge:
        im.putpixel(p, (28, 24, 48, 84 if rand(menge, *p) else 150))
    return im


def kopf(wer):
    """Kopf der stehenden Figur als Anzeigebild, hinten abgerundet."""
    im = draw(wer, "stehen").crop((18, 3, 38, 19))
    px = im.load()
    for y, weg in enumerate((9, 5, 3, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 2, 3, 5)):
        for x in range(weg):
            px[x, y] = LEER
    menge = {(x, y) for y in range(16) for x in range(20) if px[x, y][3]}
    for x, y in menge:
        if x < 6 and rand(menge, x, y):
            px[x, y] = dunkler(px[x, y], 0.6)
    return im


def dinge():
    return {
        **lade_muster("schalter"), **lade_muster("zeichen"), **lade_muster("pflanzen"),
        "symbol_leckerli": lade_muster("futter")["leckerli"],
        "haus": haus(False), "haus_vorne": haus(True), "ziel_heu": ziel_heu(), "heusack": heusack(),
        "fuss": fuss(), "vogel": vogel(), "vogel_schatten": vogel_schatten(),
        "kopf_muffin": kopf("muffin"), "kopf_brownie": kopf("brownie"),
    }
