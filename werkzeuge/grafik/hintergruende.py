"""Zeichnet je Welt einen waagrecht nahtlosen Hintergrund (480 x 220), blass und kontrastarm.

Wichtiges liegt zwischen y = 40 und y = 180, damit es bei jeder Ausrichtung im Bild ist.
"""
import random
from PIL import Image, ImageDraw
from figuren import h as rausch
from stift import dunst

B, H = 480, 220
BODEN = 168


class Endlos:
    """Wie ImageDraw, nur dass alles, was rechts hinausragt, links wieder hereinkommt."""

    def __init__(self, farbe):
        self.im = Image.new("RGB", (B, H), farbe)
        self.d = ImageDraw.Draw(self.im)

    def __getattr__(self, form):
        zeichne = getattr(self.d, form)

        def dreimal(punkte, **wie):
            for dx in (-B, 0, B):
                if isinstance(punkte[0], (tuple, list)):
                    zeichne([(x + dx, y) for x, y in punkte], **wie)
                else:
                    zeichne([p + dx if i % 2 == 0 else p for i, p in enumerate(punkte)], **wie)

        return dreimal

    def kasten(self, x1, y1, x2, y2, farbe, hell=None, tief=None):
        self.rectangle((x1, y1, x2, y2), fill=farbe)
        if hell:
            self.line((x1, y1, x2, y1), fill=hell)
        if tief:
            self.line((x1, y2, x2, y2), fill=tief)
            self.line((x2, y1, x2, y2), fill=tief)


def fenster(e, x, y, b, h, rahmen, tief, himmel, wolke):
    e.kasten(x - 4, y - 4, x + b + 4, y + h + 4, rahmen, None, tief)
    e.rectangle((x, y, x + b, y + h), fill=himmel)
    e.ellipse((x + 6, y + h // 2, x + 22, y + h // 2 + 8), fill=wolke)
    e.ellipse((x + 14, y + h // 2 - 4, x + 32, y + h // 2 + 8), fill=wolke)
    e.rectangle((x + b // 2 - 1, y, x + b // 2 + 1, y + h), fill=rahmen)
    e.rectangle((x, y + h // 2 - 12, x + b, y + h // 2 - 10), fill=rahmen)
    e.kasten(x - 8, y + h + 4, x + b + 8, y + h + 8, rahmen, None, tief)


def topfpflanze(e, x, unten, topf, topftief, blatt, blatthell):
    for dx, dy in ((-16, -30), (-10, -44), (0, -50), (10, -42), (17, -28), (-6, -26), (7, -28)):
        e.line((x, unten - 14, x + dx, unten + dy), fill=blatt, width=2)
        e.ellipse((x + dx - 5, unten + dy - 5, x + dx + 5, unten + dy + 5), fill=blatt)
        e.ellipse((x + dx - 3, unten + dy - 4, x + dx + 2, unten + dy), fill=blatthell)
    e.polygon([(x - 11, unten - 18), (x + 11, unten - 18), (x + 8, unten), (x - 8, unten)], fill=topf)
    e.polygon([(x + 4, unten - 18), (x + 11, unten - 18), (x + 8, unten), (x + 4, unten)], fill=topftief)


def gehege():
    wand, fuge, hell, tief = (216, 194, 164), (182, 154, 122), (232, 214, 188), (202, 178, 146)
    e = Endlos(wand)
    for i, y in enumerate(range(0, H, 20)):
        for yy in range(y, min(y + 20, H)):
            for x in range(0, B, 8):
                if rausch(x // 8, yy, 7) > 0.88:
                    e.d.line((x, yy, x + 7, yy), fill=tief)
        e.rectangle((0, y, B, y), fill=fuge)
        e.rectangle((0, y + 1, B, y + 1), fill=hell)
        e.line(((i * 137) % B, y, (i * 137) % B, y + 19), fill=fuge)
    for x, y in ((40, 66), (150, 110), (268, 47), (352, 130), (452, 88)):
        e.ellipse((x, y, x + 5, y + 4), fill=(170, 134, 104))
    for x in (110, 350):  # Pfosten
        e.kasten(x, 0, x + 13, H, (206, 176, 138), None, (166, 134, 100))
        e.line((x, 0, x, H), fill=(230, 206, 172))
    # Raufe mit Heu
    for i in range(170):
        x, y = 190 + int(rausch(i, 1, 2) * 86), 74 + int(rausch(i, 2, 2) * 22)
        e.line((x, y, x + int(rausch(i, 3, 2) * 14) - 7, y - int(rausch(i, 4, 2) * 9)), fill=((158, 184, 116), (180, 200, 134), (142, 168, 102))[i % 3])
    e.rectangle((184, 90, 284, 93), fill=(176, 144, 108))
    e.rectangle((192, 122, 276, 125), fill=(176, 144, 108))
    for x in range(188, 284, 12):
        e.line((x, 90, 192 + (x - 188) * 84 // 96, 124), fill=(160, 128, 94), width=2)
    # Trinkflasche
    e.rectangle((410, 70, 426, 112), fill=(196, 216, 220))
    e.rectangle((410, 84, 426, 112), fill=(170, 200, 212))
    e.rectangle((413, 72, 415, 108), fill=(226, 238, 238))
    e.rectangle((409, 112, 427, 117), fill=(150, 162, 150))
    e.line((418, 118, 424, 130), fill=(164, 164, 168), width=2)
    # Einstreu
    e.rectangle((0, BODEN, B, H), fill=(206, 176, 132))
    for x in range(0, B, 3):
        for y in range(BODEN, H, 2):
            if rausch(x, y, 9) > 0.7:
                e.d.line((x, y, x + 2, y), fill=(222, 196, 152))
    e.line((0, BODEN, B, BODEN), fill=(178, 146, 106))
    return dunst(e.im, (232, 218, 200), 0.42)


def auslauf():
    e = Endlos((232, 216, 196))
    for x in range(0, B, 24):  # zarte Tapetenstreifen
        e.rectangle((x, 0, x + 11, H), fill=(226, 208, 188))
    fenster(e, 60, 20, 84, 72, (246, 240, 230), (206, 192, 176), (196, 222, 232), (232, 242, 244))
    # Sofa
    e.rectangle((250, 92, 402, 150), fill=(176, 152, 158))
    e.rectangle((250, 92, 402, 95), fill=(196, 174, 178))
    e.line((326, 96, 326, 128), fill=(156, 132, 140))
    e.rectangle((262, 122, 390, 142), fill=(188, 166, 170))
    e.rectangle((240, 108, 262, 156), fill=(166, 142, 150))
    e.rectangle((390, 108, 412, 156), fill=(166, 142, 150))
    e.polygon([(272, 124), (276, 100), (302, 102), (300, 126)], fill=(214, 186, 134))
    # Bild und Stehlampe
    e.kasten(298, 34, 356, 74, (196, 170, 140), None, (170, 142, 114))
    e.rectangle((302, 38, 352, 70), fill=(214, 224, 208))
    e.polygon([(302, 70), (320, 50), (334, 64), (342, 56), (352, 70)], fill=(176, 194, 168))
    e.line((444, 60, 444, 160), fill=(168, 150, 136), width=2)
    e.polygon([(430, 62), (436, 38), (454, 38), (460, 62)], fill=(244, 226, 180))
    topfpflanze(e, 206, 160, (200, 160, 138), (180, 140, 120), (142, 168, 136), (166, 188, 152))
    e.rectangle((0, 150, B, 156), fill=(244, 236, 224))  # Sockelleiste
    e.line((0, 157, B, 157), fill=(200, 182, 162))
    e.rectangle((0, 158, B, H), fill=(204, 180, 152))
    # Gitter des Auslaufs
    for x in range(0, B, 12):
        e.line((x, 104, x, H), fill=(180, 178, 184))
        e.line((x + 1, 104, x + 1, H), fill=(222, 220, 222))
    for y in (104, 136, 168):
        e.rectangle((0, y, B, y + 1), fill=(176, 174, 182))
        e.line((0, y, B, y), fill=(222, 220, 222))
    for x in (0, 160, 320):
        e.kasten(x + 2, 98, x + 9, H, (208, 172, 132), (228, 198, 160), (174, 138, 104))
    return dunst(e.im, (240, 230, 216), 0.42)


def kinderzimmer():
    e = Endlos((198, 218, 206))
    for y in range(12, 160, 24):  # Tupfentapete
        for i, x in enumerate(range(0, B, 24)):
            e.rectangle((x + (12 if (y // 24) % 2 else 0), y, x + (12 if (y // 24) % 2 else 0) + 2, y + 2), fill=(214, 230, 218))
    # Regal mit Büchern und Schachteln
    holz, holztief, fach = (214, 186, 148), (182, 152, 116), (180, 186, 172)
    e.kasten(24, 36, 164, 160, holz, (232, 208, 174), holztief)
    r = random.Random(7)
    farben = [(196, 134, 126), (142, 172, 186), (220, 194, 132), (156, 180, 146), (186, 158, 186), (226, 214, 196)]
    for reihe, y in enumerate((42, 82, 122)):
        for spalte in (29, 97):
            e.rectangle((spalte, y, spalte + 62, y + 33), fill=fach)
            e.line((spalte, y, spalte + 62, y), fill=(152, 158, 146))
            x = spalte + 2
            if (reihe + spalte) % 2:
                while x < spalte + 50:
                    b, h = r.randint(4, 7), r.randint(18, 28)
                    f = r.choice(farben)
                    e.rectangle((x, y + 33 - h, x + b - 1, y + 33), fill=f)
                    e.line((x + 1, y + 37 - h, x + b - 2, y + 37 - h), fill=(236, 226, 206))
                    x += b
            else:
                e.kasten(x + 4, y + 13, x + 30, y + 33, r.choice(farben), (236, 222, 206), holztief)
                e.rectangle((x + 13, y + 19, x + 21, y + 22), fill=(236, 226, 206))
                e.ellipse((x + 36, y + 15, x + 54, y + 33), fill=r.choice(farben))
                e.line((x + 37, y + 24, x + 53, y + 24), fill=(236, 226, 206), width=3)
    fenster(e, 214, 26, 74, 64, (240, 234, 220), (190, 186, 172), (186, 214, 230), (226, 238, 242))
    # Wimpelkette
    for i, x in enumerate(range(176, 336, 16)):
        y = 12 + int(((x - 256) / 80) ** 2 * -8) + 4
        e.polygon([(x, y), (x + 12, y), (x + 6, y + 11)], fill=farben[i % 5])
    # Hochbett
    e.rectangle((344, 64, 460, 82), fill=(214, 186, 148))
    e.rectangle((352, 52, 452, 66), fill=(172, 190, 206))
    e.rectangle((352, 50, 378, 62), fill=(238, 234, 226))
    e.rectangle((344, 82, 460, 85), fill=holztief)
    for x in (344, 453):
        e.kasten(x, 44, x + 7, 160, holz, (232, 208, 174), holztief)
    for y in (96, 114, 132, 148):
        e.rectangle((420, y, 453, y + 3), fill=holz)
    e.kasten(418, 82, 422, 160, holz, None, holztief)
    # Bauklotzturm
    for x, y, f in ((222, 146, 0), (238, 146, 1), (254, 146, 2), (230, 132, 3), (246, 132, 4), (238, 118, 2)):
        e.kasten(x, y, x + 14, y + 13, farben[f], (240, 226, 206), (150, 140, 134))
    e.rectangle((0, 160, B, 166), fill=(240, 234, 220))
    e.line((0, 167, B, 167), fill=(168, 162, 146))
    e.rectangle((0, 168, B, H), fill=(204, 168, 130))
    for y in range(172, H, 8):
        e.line((0, y, B, y), fill=(188, 152, 116))
    return dunst(e.im, (222, 230, 220), 0.42)


def kueche():
    e = Endlos((236, 222, 184))
    weiss, tief, fuge = (240, 238, 232), (200, 198, 196), (214, 212, 206)
    for y in range(76, 108, 8):  # Fliesenspiegel
        for x in range(0, B, 8):
            e.rectangle((x, y, x + 7, y + 7), fill=(210, 222, 216) if (x + y) // 8 % 2 else (222, 230, 222))
    for x in (0, 60, 120, 300, 360):  # Hängekästchen
        e.kasten(x, 16, x + 58, 66, weiss, (250, 248, 244), tief)
        e.rectangle((x + 5, 21, x + 53, 61), outline=fuge)
        e.rectangle((x + 48, 50, x + 50, 57), fill=(176, 172, 172))
    e.kasten(184, 34, 292, 38, (208, 180, 144), None, (176, 148, 116))  # Bord mit Häferln
    for x, f in ((192, (196, 146, 132)), (212, (150, 176, 184)), (232, (216, 192, 136)), (256, (158, 182, 150))):
        e.rectangle((x, 22, x + 11, 33), fill=f)
        e.rectangle((x + 12, 25, x + 14, 30), outline=f)
    for x in (0, 60, 120, 180, 240, 300, 360):  # Unterkästchen
        e.kasten(x, 114, x + 58, 164, weiss, (250, 248, 244), tief)
        if x == 180:
            e.rectangle((x + 6, 126, x + 52, 156), fill=(150, 152, 160), outline=(188, 188, 192))
            for k in range(4):
                e.ellipse((x + 8 + k * 12, 117, x + 12 + k * 12, 121), fill=(160, 158, 162))
        else:
            e.rectangle((x + 5, 119, x + 53, 159), outline=fuge)
            e.rectangle((x + 26, 122, x + 34, 124), fill=(176, 172, 172))
    e.kasten(-2, 108, 420, 113, (206, 182, 150), (226, 206, 178), (172, 146, 118))
    e.rectangle((192, 92, 224, 107), fill=(178, 150, 146))  # Topf auf dem Herd
    e.rectangle((188, 95, 228, 97), fill=(160, 132, 130))
    e.rectangle((76, 90, 92, 107), fill=(170, 192, 160))
    e.rectangle((79, 87, 89, 90), fill=(208, 180, 144))
    e.kasten(422, 24, 476, 164, (226, 232, 232), (244, 246, 246), (186, 194, 198))  # Kühlschrank
    e.line((422, 72, 476, 72), fill=(186, 194, 198))
    e.rectangle((427, 54, 429, 68), fill=(170, 176, 182))
    e.rectangle((427, 78, 429, 98), fill=(170, 176, 182))
    e.rectangle((444, 88, 460, 102), fill=(236, 214, 150))
    e.rectangle((0, 164, B, 171), fill=(178, 176, 178))
    for i, x in enumerate(range(0, B, 24)):
        e.rectangle((x, 172, x + 23, H), fill=(204, 206, 206) if i % 2 else (222, 222, 218))
    return dunst(e.im, (242, 236, 218), 0.42)


def garten():
    e = Endlos((158, 206, 234))
    for y, f in ((40, (172, 214, 236)), (72, (188, 222, 238)), (100, (206, 230, 238))):
        e.rectangle((0, y, B, H), fill=f)
        for x in range(0, B, 4):
            if x % 8:
                e.rectangle((x, y - 1, x + 1, y - 1), fill=f)
    for x, y, g in ((50, 34, 1.0), (200, 58, 0.7), (330, 26, 1.2), (440, 66, 0.6)):  # Wolken
        for dx, dy, r in ((0, 0, 10), (13, -5, 13), (29, -1, 11), (41, 3, 7)):
            a, b, q = x + dx * g, y + dy * g, r * g
            e.ellipse((a - q, b - q * 0.7, a + q, b + q * 0.7), fill=(244, 248, 248))
        e.rectangle((x - 9 * g, y + 4 * g, x + 47 * g, y + 9 * g), fill=(224, 236, 242))
    for x, w, h in ((40, 150, 36), (190, 190, 48), (350, 170, 40)):  # Hügel
        e.ellipse((x - w // 2, 128 - h, x + w // 2, 128 + h), fill=(170, 204, 186))
    for x, y, r in ((92, 96, 22), (112, 104, 18), (74, 106, 17), (396, 92, 24), (420, 102, 18), (374, 104, 18)):  # Obstbäume
        e.rectangle((x - 2, y, x + 2, 140), fill=(164, 140, 116))
        e.ellipse((x - r, y - r, x + r, y + r * 0.8), fill=(142, 186, 128))
        e.ellipse((x - r * 0.7, y - r * 0.8, x + r * 0.3, y), fill=(162, 202, 142))
    # Gartenhäuschen
    e.rectangle((226, 96, 284, 142), fill=(214, 186, 152))
    for x in range(232, 284, 8):
        e.line((x, 96, x, 142), fill=(196, 166, 132))
    e.polygon([(218, 98), (255, 70), (292, 98)], fill=(196, 140, 122))
    e.rectangle((234, 108, 246, 142), fill=(176, 146, 116))
    e.rectangle((258, 108, 274, 122), fill=(200, 222, 228), outline=(240, 234, 222))
    # Zaun, Hecke, Wiese
    for x in range(0, B, 12):
        e.polygon([(x + 1, 122), (x + 4, 118), (x + 7, 122), (x + 7, 150), (x + 1, 150)], fill=(238, 234, 222))
        e.line((x + 7, 122, x + 7, 150), fill=(208, 202, 188))
    for y in (127, 140):
        e.rectangle((0, y, B, y + 2), fill=(228, 222, 208))
    for i in range(0, B, 15):
        r = 9 + int(rausch(i, 1, 8) * 6)
        e.ellipse((i - r, 150 - r, i + r, 150 + r), fill=(130, 176, 118))
        e.ellipse((i - r + 3, 151 - r, i + 2, 150), fill=(148, 190, 130))
    e.rectangle((0, 152, B, H), fill=(156, 200, 122))
    for x in range(0, B, 3):
        for y in range(154, H, 4):
            v = rausch(x, y, 5)
            if v > 0.82:
                e.d.line((x, y, x, y + 2), fill=(174, 212, 138))
            elif v < 0.012:
                e.d.rectangle((x, y, x + 1, y + 1), fill=(246, 246, 236))
    return dunst(e.im, (224, 236, 232), 0.32)


WELTEN = {"gehege": gehege, "auslauf": auslauf, "kinderzimmer": kinderzimmer, "kueche": kueche, "garten": garten}
