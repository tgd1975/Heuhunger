"""Stibitzt!: Küchentisch bei Nacht und bei Licht, die Maus als Zeiger, Geschirr von oben, Schüssel, Titel,
dazu Dose, Lade und Hilfsmaus fürs Knacken. Fürs Kurbeln das Küchenregal von der Seite, Korb, Glas und Brett.

Die Maße stehen in stibitzt/daten/bilder.json, damit Bild und Spiel zusammenpassen.
"""
import json
import math
import random
from PIL import ImageDraw
from figuren import h as rausch
from kuckuck import titel
from stift import ORT, dunkler, misch, neu, umrande

MASSE = json.loads((ORT.parents[1] / "stibitzt" / "daten" / "bilder.json").read_text())
REGAL = json.loads((ORT.parents[1] / "stibitzt" / "daten" / "ansicht.json").read_text())["kurbeln"]
BREITE, HOEHE = 320, 180
BRETT = 36
HOLZ = [(198, 148, 92), (190, 140, 86), (204, 156, 100), (186, 138, 84), (196, 146, 90)]
NACHT, MOND = (28, 36, 84), (150, 176, 226)
GRAU, GRAU_HELL, GRAU_TIEF = (150, 152, 166), (190, 192, 204), (112, 112, 130)
ROSA, ROSA_TIEF, AUGE = (244, 164, 172), (206, 118, 132), (40, 36, 48)


def tisch_hell():
    """Bretter mit Maserung, Fugen und ein paar Bröseln."""
    im = neu(BREITE, HOEHE)
    d, r = ImageDraw.Draw(im), random.Random(31)
    for i in range(HOEHE // BRETT):
        farbe = HOLZ[i % len(HOLZ)]
        oben = i * BRETT
        d.rectangle((0, oben, BREITE, oben + BRETT - 1), fill=farbe)
        for _ in range(46):
            x, y, lang = r.randrange(-20, BREITE), oben + r.randrange(2, BRETT - 2), r.randrange(8, 34)
            d.line((x, y, x + lang, y), fill=misch(farbe, dunkler(farbe, 0.8), r.uniform(0.25, 0.6)))
        d.line((0, oben, BREITE, oben), fill=misch(farbe, (255, 236, 200), 0.35))
        d.line((0, oben + BRETT - 1, BREITE, oben + BRETT - 1), fill=dunkler(farbe, 0.62))
        stoss = r.randrange(40, BREITE - 40)
        d.line((stoss, oben, stoss, oben + BRETT - 1), fill=dunkler(farbe, 0.7))
    for _ in range(26):
        im.putpixel((r.randrange(BREITE), r.randrange(HOEHE)), (232, 204, 150, 255))
    return im


def mondlicht(x, y):
    """Fenster mit Kreuz, schräg auf den Tisch geworfen. Liefert 0 bis 1."""
    u, v = x - 0.55 * y - 96, y - 26
    if not (0 <= u < 112 and 0 <= v < 128):
        return 0.0
    return 0.0 if 52 <= u < 59 or 60 <= v < 66 else 1.0


def tisch_nacht(hell):
    im = hell.copy()
    for y in range(HOEHE):
        for x in range(BREITE):
            p = im.getpixel((x, y))
            dunkel = misch(p, NACHT, 0.7)
            im.putpixel((x, y), misch(dunkel, MOND, 0.13) if mondlicht(x, y) else dunkel)
    return im


def maus(gedrueckt):
    """Schaut nach links oben, die Nase ist die Zeigerspitze."""
    b, h = MASSE["maus"]["breite"], MASSE["maus"]["hoehe"]
    im = neu(b, h)
    for y in range(h):
        for x in range(b):
            lang, quer = (x + y) / math.sqrt(2), (x - y) / math.sqrt(2)
            # Vorn spitz, hinten rund.
            halb = 1.0 + lang * 0.58 if lang < 7 else math.sqrt(max(0, 1 - ((lang - 9.5) / 8.2) ** 2)) * 5.4
            if abs(quer) <= halb and lang < 17.4:
                im.putpixel((x, y), (GRAU_HELL if quer > 1.6 and lang > 3 else GRAU_TIEF if quer < -3 else GRAU) + (255,))
    umrande(im, 0.5)
    d = ImageDraw.Draw(im)
    for ox, oy in ((7, 1), (1, 7)):
        d.ellipse((ox, oy, ox + 4, oy + 4), fill=(74, 72, 88))
        d.rectangle((ox + 1, oy + 1, ox + 3, oy + 3), fill=ROSA_TIEF if gedrueckt else ROSA)
    for x, y in ((5, 3), (3, 5)):
        im.putpixel((x, y), AUGE + (255,))
    d.rectangle((0, 0, 1, 1), fill=ROSA)
    # Tastenrille und Rad: Sie ist ja doch eine Computermaus.
    for i in (7, 8, 9):
        im.putpixel((i, i), (96, 98, 116, 255))
    im.putpixel((8, 8), (252, 212, 72, 255) if gedrueckt else (74, 72, 88, 255))
    return im


def geschirr(art):
    """Ein Glas oder Häferl genau von oben."""
    b = MASSE["geschirr"]["breite"]
    rand, licht, inhalt, tief = {
        "glas": ((140, 176, 206), (226, 244, 255), (84, 112, 150), (66, 90, 128)),
        "milch": ((150, 184, 210), (232, 246, 255), (232, 234, 238), (196, 202, 216)),
        "kakao": ((214, 108, 84), (250, 178, 146), (124, 80, 58), (98, 60, 46)),
    }[art]
    im, m = neu(b, b), b // 2
    for y in range(b):
        for x in range(b):
            r, schraeg = math.hypot(x - m, y - m), x + y - 2 * m
            if r <= 7.3:
                farbe = dunkler(rand, 0.5)[:3] if r > 6.4 else (licht if schraeg < -3 else rand) if r > 4.6 else tief if schraeg < -2 else inhalt
                im.putpixel((x, y), farbe + (255,))
    im.putpixel((m + 2, m + 2), licht + (255,))
    return im


def schuessel():
    b, h = MASSE["schuessel"]["breite"], MASSE["schuessel"]["hoehe"]
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    d.ellipse((1, 4, b - 2, h - 1), fill=(56, 84, 108))
    d.ellipse((0, 0, b - 1, h - 5), fill=(56, 84, 108))
    d.ellipse((1, 1, b - 2, h - 6), fill=(150, 200, 216))
    d.arc((1, 1, b - 2, h - 6), 170, 300, fill=(222, 244, 246))
    d.ellipse((5, 4, b - 6, h - 9), fill=(74, 116, 140))
    d.ellipse((7, 7, b - 8, h - 9), fill=(98, 146, 168))
    for i in range(6, b - 6, 7):  # Tupfen an der Wand
        y = h - 4 - round(5 * (abs(i - b / 2) / (b / 2)) ** 2.4)
        if rausch(i, 1, 5) > 0.1:
            d.point((i, y), fill=(222, 244, 246))
    return im


BLECH_RAND, BLECH, BLECH_HELL, BLECH_TIEF = (66, 70, 86), (174, 180, 192), (224, 230, 236), (116, 122, 138)
ROT, ROT_TIEF, ROT_HELL = (194, 42, 48), (112, 22, 36), (232, 84, 70)
BLAU, BLAU_HELL, BLAU_TIEF, BLAU_RAND = (72, 142, 214), (148, 204, 244), (34, 72, 134), (24, 36, 70)
MESSING, MESSING_HELL, MESSING_TIEF = (252, 212, 72), (255, 244, 180), (138, 88, 24)
# Die gemeinte Taste an der Hilfsmaus: viel heller als die andere, das sieht man auch ohne Farbe.
MESSING_LICHT = (255, 232, 96)
DUNKEL, DUNKEL_HELL = (46, 40, 50), (84, 58, 44)


def scheibe(d, cx, cy, r, farbe):
    """Ein Kreis aus ganzen Pixeln, Mitte zwischen den Pixeln."""
    for y in range(int(cy - r), int(cy + r) + 1):
        for x in range(int(cx - r), int(cx + r) + 1):
            if (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r:
                d.point((x, y), fill=farbe)


# Die Lasche zum Aufziehen, schräg am Deckel: unten der Ring fürs Kralle-Einhaken, oben die Niete.
LASCHE = [
    [
        "......KKK.",
        ".....KHHHK",
        ".....KHKHK",
        "...KKHHHHK",
        "..KHHHHKK.",
        ".KHKKHHK..",
        "KHKDDKHK..",
        "KHKDKKHK..",
        "KHHKKHHK..",
        ".KHHHHK...",
        "..KKKK....",
    ],
    [
        ".....KK.",
        "....KHHK",
        "...KHHHK",
        "..KKHKK.",
        ".KHHHK..",
        "KHDDHK..",
        "KHDDHK..",
        ".KHHK...",
        "..KK....",
    ],
]


def lege(im, muster, mx, my, farben):
    """Ein kleines Zeichenmuster mittig auf (mx, my)."""
    x0, y0 = mx - len(muster[0]) // 2, my - len(muster) // 2
    for y, zeile in enumerate(muster):
        for x, z in enumerate(zeile):
            if z in farben:
                im.putpixel((x0 + x, y0 + y), farben[z] + (255,))


def dose(groesse, offen):
    """Eine Konservendose schräg von oben: runder Deckel mit Lasche, darunter ein roter Streifen. Offen klappt der Deckel auf."""
    b, h = MASSE["dose"]["breite"], MASSE["dose"]["hoehe"]
    mass = MASSE["dose"]["groessen"][groesse]
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    wand = 4 if groesse == 0 else 3
    r = mass["b"] / 2
    cx, cy = b / 2, h / 2 - wand / 2
    # Die Seitenwand mit dem Etikett
    for i in range(wand, 0, -1):
        scheibe(d, cx, cy + i, r, BLECH_TIEF if i == wand else ROT)
    for y in range(h):
        for x in range(b):
            p = im.getpixel((x, y))
            if p[:3] == ROT:
                q = (x + 0.5 - cx) / r
                im.putpixel((x, y), (ROT_HELL if q < -0.45 else ROT_TIEF if q > 0.45 else ROT) + (255,))
    # Der Falz oben
    for y in range(h):
        for x in range(b):
            u, v = x + 0.5 - cx, y + 0.5 - cy
            weit = math.hypot(u, v)
            if weit > r:
                continue
            licht = u + v < 0
            if weit > r - 1:
                farbe = BLECH_HELL if licht else BLECH_TIEF
            elif weit > r - 2:
                farbe = BLECH
            elif weit > r - 3:
                farbe = BLECH_TIEF if licht else BLECH_HELL
            elif offen:
                # Hineinschauen: hinten sieht man die Innenwand, vorne ist es finster.
                farbe = BLECH_TIEF if math.hypot(u, v - wand) > r - 3 else DUNKEL
            elif groesse == 0 and r * 0.6 < weit <= r * 0.6 + 1:
                farbe = BLECH_TIEF if licht else BLECH_HELL
            else:
                farbe = BLECH_HELL if u + v < -r * 0.45 else BLECH
            im.putpixel((x, y), farbe + (255,))
    mx, my = int(cx), int(cy)
    if not offen:
        lege(im, LASCHE[groesse], mx, my, {"K": BLECH_RAND, "H": BLECH_HELL, "D": BLECH_TIEF})
    umrandung(im, BLECH_RAND)
    if offen:
        # Der Deckel steht hinten hochgeklappt, man sieht seine Innenseite und die Lasche.
        breit, hoch = int(mass["b"] * 0.82), int(mass["h"] * 0.5)
        deckel = neu(b, h)
        dd = ImageDraw.Draw(deckel)
        unten = int(cy - r) + 4
        links = mx - breit // 2
        dd.ellipse((links, unten - hoch, links + breit, unten), fill=BLECH, outline=BLECH_RAND)
        dd.ellipse((links + 3, unten - hoch + 2, links + breit - 3, unten - 3), outline=BLECH_HELL)
        dd.rectangle((mx - 2, unten - hoch - 1, mx + 2, unten - hoch + 2), fill=BLECH_HELL, outline=BLECH_RAND)
        im.alpha_composite(deckel)
    return im


def umrandung(im, farbe):
    """Ein Pixel dunkler Rand rundherum, außen an der Form."""
    px = im.load()
    voll = {(x, y) for y in range(im.height) for x in range(im.width) if px[x, y][3]}
    for x, y in voll:
        if any((x + a, y + c) not in voll for a, c in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            px[x, y] = farbe + (255,)


def lade(groesse, offen):
    """Ein kleines Kasterl mit einer Lade, eckig und mit Füßen. Offen steht die Lade nach vorn heraus."""
    b, h = MASSE["lade"]["breite"], MASSE["lade"]["hoehe"]
    mass = MASSE["lade"]["groessen"][groesse]
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    bb, hh = mass["b"], mass["h"]
    x0, y0 = (b - bb) // 2, (h - hh) // 2
    x1, y1 = x0 + bb - 1, y0 + hh - 1
    platte = round(hh * 0.28)
    fuss = 3 if groesse == 0 else 2
    # Die Platte oben, etwas von oben gesehen, und darunter die Vorderseite
    d.rectangle((x0, y0, x1, y0 + platte), fill=BLAU_HELL, outline=BLAU_RAND)
    d.line((x0 + 2, y0 + 1, x1 - 2, y0 + 1), fill=BLECH_HELL)
    d.rectangle((x0 + 1, y0 + platte, x1 - 1, y1 - fuss), fill=BLAU, outline=BLAU_RAND)
    d.line((x0 + 2, y0 + platte + 1, x1 - 2, y0 + platte + 1), fill=BLAU_HELL)
    d.line((x1 - 2, y0 + platte + 2, x1 - 2, y1 - fuss - 1), fill=BLAU_TIEF)
    for fx in (x0 + 2, x1 - 5):
        d.rectangle((fx, y1 - fuss, fx + 3, y1), fill=BLAU_TIEF, outline=BLAU_RAND)
    # Die Lade
    lx0, lx1 = x0 + 4, x1 - 4
    ly0, ly1 = y0 + platte + 3, y1 - fuss - 2
    if offen:
        vor = 9 if groesse == 0 else 7
        d.rectangle((lx0, ly0, lx1, ly1), fill=DUNKEL, outline=BLAU_RAND)
        # Seiten und Boden der herausgezogenen Lade
        d.rectangle((lx0, ly0 + 2, lx1, ly0 + vor + 1), fill=DUNKEL_HELL, outline=BLAU_RAND)
        d.rectangle((lx0 + 2, ly0 + 2, lx1 - 2, ly0 + vor), fill=DUNKEL)
        ly0, ly1 = ly0 + vor, ly1 + vor
    d.rectangle((lx0, ly0, lx1, ly1), fill=BLAU, outline=BLAU_RAND)
    d.line((lx0 + 1, ly0 + 1, lx1 - 1, ly0 + 1), fill=BLAU_HELL)
    d.line((lx0 + 1, ly1 - 1, lx1 - 1, ly1 - 1), fill=BLAU_TIEF)
    # Der Knopf
    mx, my = b // 2, (ly0 + ly1) // 2 + 1
    gross = 3 if groesse == 0 else 2
    d.ellipse((mx - gross, my - gross, mx + gross - 1, my + gross - 1), fill=MESSING, outline=MESSING_TIEF)
    d.point((mx - 1, my - 1), fill=MESSING_HELL)
    return im


def hilfsmaus(taste):
    """Eine Maus von oben, groß genug, dass man die zwei Tasten sieht. Die gemeinte leuchtet und hat Striche darüber."""
    b, h = MASSE["hilfsmaus"]["breite"], MASSE["hilfsmaus"]["hoehe"]
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    mx = b // 2
    x0, x1, y0, y1 = mx - 6, mx + 6, 4, h - 1
    d.rounded_rectangle((x0, y0, x1, y1), radius=6, fill=GRAU_HELL, outline=DUNKEL)
    mitte = y0 + 8
    for name, (a, e) in (("links", (x0, mx)), ("rechts", (mx, x1))):
        hell = name == taste
        halb = neu(b, h)
        ImageDraw.Draw(halb).rounded_rectangle((x0, y0, x1, y1), radius=6, fill=(MESSING_LICHT if hell else GRAU_TIEF) + (255,), outline=DUNKEL)
        im.alpha_composite(halb.crop((a, y0, e + 1, mitte + 1)), (a, y0))
        if hell:
            d.line((a + 3, y0 + 2, e - 2, y0 + 2) if name == "rechts" else (a + 2, y0 + 2, e - 3, y0 + 2), fill=MESSING_HELL)
            r = 1 if name == "rechts" else -1
            aussen = x1 if name == "rechts" else x0
            # Drei Striche schräg weg von der Taste: So sieht man sie auch ohne Farbe.
            for sx, sy in ((aussen + r, y0 + 3), (aussen - r, y0 - 1), (mx + 2 * r, y0 - 2)):
                for i in range(2):
                    px, py = sx + r * i, sy - i
                    if 0 <= px < b and 0 <= py < h:
                        d.point((px, py), fill=(255, 255, 255))
    d.line((x0 + 1, mitte, x1 - 1, mitte), fill=DUNKEL)
    d.line((mx, y0, mx, mitte), fill=DUNKEL)
    d.rectangle((mx - 1, y0 + 2, mx + 1, y0 + 5), fill=BLECH_HELL, outline=DUNKEL)
    return im


FLIESE, FUGE = [(226, 214, 190), (218, 206, 182), (232, 220, 196)], (188, 174, 152)
BAUM, BAUM_HELL, BAUM_TIEF = (150, 104, 62), (188, 138, 86), (96, 64, 44)
EISEN = (108, 108, 124)


def leiste(d, x0, y0, x1, y1):
    """Ein Stück Holz mit Licht von oben und Schatten unten."""
    d.rectangle((x0, y0, x1, y1), fill=BAUM)
    d.line((x0, y0, x1, y0), fill=BAUM_HELL)
    d.line((x0, y1, x1, y1), fill=BAUM_TIEF)


def vorrat(d, x, boden, art, farbe):
    """Was sonst noch im Regal steht: Dose, Häferl oder Topf, flau, damit es nicht nach Ziel aussieht."""
    wand = FLIESE[0]
    f, t = misch(farbe, wand, 0.3), misch(dunkler(farbe, 0.6), wand, 0.2)
    b, h = {"dose": (13, 18), "haeferl": (10, 10), "topf": (20, 12)}[art]
    d.rectangle((x, boden - h, x + b, boden - 1), fill=f, outline=t)
    if art == "dose":
        d.rectangle((x + 1, boden - h - 3, x + b - 1, boden - h), fill=t)
        d.rectangle((x + 3, boden - 12, x + b - 3, boden - 6), fill=misch(wand, f, 0.2))
    elif art == "haeferl":
        d.rectangle((x + b + 1, boden - 8, x + b + 3, boden - 4), outline=t)
    else:
        d.line((x - 2, boden - h, x + b + 2, boden - h), fill=t)
        d.rectangle((x + b // 2 - 2, boden - h - 3, x + b // 2 + 2, boden - h - 1), fill=t)
        d.line((x - 3, boden - 8, x, boden - 8), fill=t)
        d.line((x + b, boden - 8, x + b + 3, boden - 8), fill=t)


def regal_hell():
    """Geflieste Küchenwand mit dem Regal von der Seite. In der Mitte bleibt sie frei, dort fährt der Korb."""
    im = neu(BREITE, HOEHE)
    d, r = ImageDraw.Draw(im), random.Random(47)
    for y in range(-6, HOEHE, 22):
        for x in range(-4, BREITE, 22):
            d.rectangle((x, y, x + 21, y + 21), fill=r.choice(FLIESE), outline=FUGE)
    for x, boden, art, farbe in (
        (14, 104, "dose", (196, 96, 80)), (32, 104, "dose", (110, 150, 180)), (52, 104, "haeferl", (232, 188, 90)),
        (16, 148, "topf", (150, 156, 170)), (50, 148, "haeferl", (120, 170, 110)), (254, 62, "haeferl", (110, 150, 180)),
        (276, 62, "dose", (232, 188, 90)), (250, 106, "topf", (196, 96, 80)), (284, 106, "haeferl", (232, 236, 240)),
        (258, 150, "dose", (120, 170, 110)), (278, 150, "dose", (150, 120, 170)),
    ):
        vorrat(d, x, boden, art, farbe)
    for y in (104, 148):
        leiste(d, 6, y, 78, y + 3)
    for y in (62, 106, 150):
        leiste(d, 242, y, 313, y + 3)
    # Seitenwangen und oben der Balken mit der Rolle
    for x in (0, 313):
        d.rectangle((x, 19, x + 6, HOEHE - 1), fill=BAUM, outline=BAUM_TIEF)
        d.line((x + 1, 20, x + 1, HOEHE - 2), fill=BAUM_HELL)
    leiste(d, 0, 17, BREITE - 1, 21)
    rolle, kurbel, fuss = REGAL["rolle"], REGAL["kurbel"], REGAL["brownie"]["y"]
    x, y, halb = rolle["x"], rolle["y"], rolle["r"]
    d.rectangle((x - 1, 22, x + 1, y - halb), fill=EISEN)
    # Brownies Brett mit Konsole, darauf die Winde
    leiste(d, 6, fuss, 84, fuss + 3)
    d.polygon(((7, fuss + 4), (20, fuss + 4), (7, fuss + 15)), fill=BAUM_TIEF)
    x, y = kurbel["x"], kurbel["y"]
    d.rectangle((x - 2, y, x + 2, fuss - 1), fill=BAUM, outline=BAUM_TIEF)
    return im


def korb(teil):
    """Ein Korb von der Seite. „hinten“ ist Henkel und Höhlung, „vorn“ das Geflecht samt roter Schleife in der Mitte."""
    m = MASSE["korb"]
    b, h, mitte = m["breite"], m["hoehe"], m["mitte"]
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    rand, unten = mitte - 6, h - 1
    weide, hell, tief = (206, 150, 84), (240, 196, 122), (112, 72, 40)
    if teil == "hinten":
        d.arc((3, 0, b - 4, rand * 2 + 2), 180, 360, fill=tief, width=2)
        d.arc((4, 1, b - 5, rand * 2 + 1), 190, 350, fill=hell)
        d.rectangle((1, rand, b - 2, rand + 4), fill=(92, 58, 36))
        return im
    form = ((1, rand + 2), (b - 2, rand + 2), (b - 5, unten), (4, unten))
    d.polygon(form, fill=weide, outline=tief)
    for y in range(rand + 4, unten, 2):
        for x in range(3, b - 3):
            if (x // 2 + y // 2) % 2 and im.getpixel((x, y))[:3] == weide:
                im.putpixel((x, y), dunkler(weide, 0.8))
    d.rectangle((0, rand, b - 1, rand + 2), fill=hell, outline=tief)
    d.line((2, mitte, b - 3, mitte), fill=(200, 64, 56))
    d.line((3, mitte + 1, b - 4, mitte + 1), fill=(130, 36, 40))
    d.rectangle((b // 2 - 2, mitte - 1, b // 2 + 1, mitte + 1), fill=(236, 108, 92))
    return im


def glas():
    """Ein volles Wasserglas von der Seite."""
    b, h = MASSE["glas"]["breite"], MASSE["glas"]["hoehe"]
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    d.polygon(((0, 0), (b - 1, 0), (b - 2, h - 1), (1, h - 1)), fill=(196, 230, 250), outline=(92, 132, 172))
    d.rectangle((2, 5, b - 3, h - 3), fill=(92, 162, 220))
    d.line((2, 5, b - 3, 5), fill=(200, 236, 255))
    d.line((0, 0, b - 1, 0), fill=(240, 252, 255))
    d.line((2, 1, 2, h - 3), fill=(255, 255, 255))
    return im


def brett():
    """Ein kurzes Brett mit Konsole am äußeren Ende. Links wird es gespiegelt."""
    b, h = MASSE["brett"]["breite"], MASSE["brett"]["hoehe"]
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, b - 1, 2), fill=(212, 160, 100))
    d.line((0, 0, b - 1, 0), fill=(248, 206, 142))
    d.line((0, 2, b - 1, 2), fill=BAUM_TIEF)
    d.polygon(((b - 9, 3), (b - 1, 3), (b - 1, h - 1)), fill=BAUM, outline=BAUM_TIEF)
    return im


def baue(ziel, bogen):
    hell = tisch_hell()
    m, g, k = MASSE["maus"], MASSE["geschirr"], MASSE["korb"]
    regal = regal_hell()
    alle = {
        "tisch-hell": hell,
        "tisch-nacht": tisch_nacht(hell),
        "maus": bogen([maus(name == "gedrueckt") for name in m["bilder"]], m["breite"], m["hoehe"]),
        "geschirr": bogen([geschirr(name) for name in g["bilder"]], g["breite"], g["hoehe"]),
        "schuessel": schuessel(),
        "dose": bogen([dose(g, o) for g in (0, 1) for o in (False, True)], MASSE["dose"]["breite"], MASSE["dose"]["hoehe"]),
        "lade": bogen([lade(g, o) for g in (0, 1) for o in (False, True)], MASSE["lade"]["breite"], MASSE["lade"]["hoehe"]),
        "hilfsmaus": bogen([hilfsmaus(n) for n in MASSE["hilfsmaus"]["bilder"]], MASSE["hilfsmaus"]["breite"], MASSE["hilfsmaus"]["hoehe"]),
        "regal-hell": regal,
        "regal-nacht": tisch_nacht(regal),
        "korb": bogen([korb(name) for name in k["bilder"]], k["breite"], k["hoehe"]),
        "glas": glas(),
        "brett": brett(),
        "titel": titel("STIBITZT!"),
    }
    for name, im in alle.items():
        im.save(ziel / f"stibitzt-{name}.png")
