"""Hatschi: Fliesen, Bretter und die drei Badezimmer dahinter."""
from PIL import ImageDraw
from figuren import h as rausch
from hatschi_blasen import blase, schaumball
from stift import dunkler, dunst, misch, neu

F = 8
# Rand, Schatten, Grund, Licht, Glanz
MAUERN = {
    "fliese": ((30, 70, 92), (44, 104, 128), (62, 134, 156), (94, 170, 188), (170, 220, 228)),
    "holzwand": ((58, 34, 26), (92, 56, 40), (128, 82, 56), (164, 112, 76), (206, 158, 112)),
    "polster": ((52, 34, 62), (86, 58, 98), (118, 82, 128), (154, 114, 160), (198, 160, 200)),
    "stein": ((40, 46, 56), (70, 80, 92), (100, 112, 124), (136, 148, 158), (184, 194, 200)),
    "emaille": ((92, 112, 140), (190, 206, 222), (226, 236, 244), (246, 250, 254), (255, 255, 255)),
}
BRETTER = {
    "holz": ((92, 52, 32), (150, 92, 52), (202, 142, 84), (234, 184, 120)),
    "nuss": ((52, 30, 26), (98, 58, 44), (142, 90, 62), (190, 134, 92)),
    "latte": ((66, 44, 60), (128, 92, 92), (190, 150, 128), (232, 204, 172)),
    "bohle": ((44, 36, 40), (104, 82, 66), (156, 128, 92), (204, 178, 130)),
    "glas": ((40, 96, 120), (92, 172, 188), (156, 218, 224), (232, 252, 252)),
}


def mauer(art):
    """Zwei Füllungen und vier Kanten, die das Spiel nach Bedarf darüberlegt: oben, unten, links, rechts."""
    rand, tief, grund, licht, glanz = MAUERN[art]
    bilder = []
    for nr in (0, 1):
        im = neu(F, F, grund + (255,))
        d = ImageDraw.Draw(im)
        if art == "fliese":
            d.rectangle((0, 0, 7, 7), outline=tief)
            d.line((1, 1, 6, 1), fill=licht)
            d.line((1, 1, 1, 6), fill=licht)
            if nr:
                d.point([(2, 2), (3, 2), (2, 3)], fill=glanz)
        elif art == "polster":
            d.line((0, 7, 7, 0), fill=tief)
            d.line((0, 0, 7, 7), fill=licht if nr else tief)
            d.rectangle((3, 3, 4, 4), fill=glanz)
        elif art == "stein":
            d.rectangle((0, 0, 7, 3), outline=tief)
            d.rectangle((-4 + nr * 2, 4, 3 + nr * 2, 7), outline=tief)
            d.line((1, 1, 5, 1), fill=licht)
        elif art == "holzwand":
            d.line((7, 0, 7, 7), fill=tief)
            d.line((0, 0, 0, 7), fill=licht)
            d.line((3, 1 + nr * 3, 3, 4 + nr * 3), fill=tief)
        elif nr:
            d.line((2, 5, 5, 5), fill=tief)
        bilder.append(im)
    kanten = {"oben": ((0, 0, 7, 0), (0, 1, 7, 1)), "unten": ((0, 7, 7, 7), (0, 6, 7, 6)), "links": ((0, 0, 0, 7), (1, 0, 1, 7)), "rechts": ((7, 0, 7, 7), (6, 0, 6, 7))}
    for seite, (aussen, innen) in kanten.items():
        im = neu(F, F)
        d = ImageDraw.Draw(im)
        d.line(innen, fill=glanz if seite in ("oben", "links") else tief)
        d.line(aussen, fill=rand)
        bilder.append(im)
    return bilder


def brett(art):
    """Linkes Ende, zwei Mittelstücke, rechtes Ende, Schatten darunter."""
    rand, tief, grund, licht = BRETTER[art]
    bilder = []
    for nr in range(4):
        im = neu(F, F)
        d = ImageDraw.Draw(im)
        d.rectangle((0, 0, 7, 5), fill=grund)
        d.line((0, 0, 7, 0), fill=rand)
        d.line((0, 1, 7, 1), fill=licht)
        d.line((0, 4, 7, 4), fill=tief)
        d.line((0, 5, 7, 5), fill=rand)
        if art in ("holz", "nuss", "latte", "bohle") and nr in (1, 2):
            d.line(((1, 3, 4, 3), (4, 2, 6, 2))[nr - 1], fill=tief)
        if art == "glas" and nr == 1:
            d.line((2, 3, 4, 2), fill=licht)
        for x, seite in ((0, 0), (7, 3)):
            if nr == seite:
                d.line((x, 0, x, 5), fill=rand)
                im.putpixel((x, 0), (0, 0, 0, 0))
                im.putpixel((x, 5), (0, 0, 0, 0))
        bilder.append(im)
    schatten = neu(F, F)
    ImageDraw.Draw(schatten).rectangle((0, 0, 7, 1), fill=(30, 50, 80, 46))
    return [*bilder, schatten]


def leine():
    """Wäscheleine, hängt leicht durch."""
    im = neu(F, F)
    d = ImageDraw.Draw(im)
    d.line((0, 1, 7, 1), fill=(236, 230, 214))
    d.line((0, 2, 7, 2), fill=(120, 104, 96))
    return [im]


def broesel():
    """Kekskante: ausgefranst und mit Schokostückchen, nie mit einem Brett zu verwechseln. Ganz, ganz, knirscht, Reste."""
    keks, licht, tief, rand, schoko = (222, 176, 112), (246, 214, 158), (184, 134, 78), (118, 74, 44), (104, 64, 50)
    bilder = []
    for nr in range(4):
        im = neu(F, F)
        d = ImageDraw.Draw(im)
        if nr == 3:  # nur noch Brösel, hier wächst es nach
            for x, y in ((1, 3), (4, 1), (6, 4), (3, 5)):
                d.point((x, y), fill=keks + (150,))
            bilder.append(im)
            continue
        for x in range(F):
            unten = 5 + (x * 5 + nr * 3) % 7 % 3
            d.line((x, 0, x, unten), fill=keks)
            d.point((x, unten), fill=rand)
            d.point((x, 0), fill=rand if (x + nr) % 4 else tief)
            d.point((x, 1), fill=licht)
        d.rectangle(((2, 3, 3, 4), (5, 2, 6, 3), (1, 2, 2, 3))[nr], fill=schoko)
        if nr == 2:  # Risse
            d.line((4, 0, 3, 3, 5, 5), fill=rand)
            d.line((0, 3, 2, 4), fill=rand)
            d.point((6, 5), fill=(0, 0, 0, 0))
        bilder.append(im)
    return bilder


def feder(pose, b, h):
    """Sprungfeder mit rotem Teller"""
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    oben = {"ruht": h - 9, "gespannt": h - 5, "schnellt": 1}[pose]
    m, runden = b // 2, 3
    schritt = (h - 2 - oben - 2) / runden
    for i in range(runden):
        y = oben + 2 + i * schritt
        d.line((m - 5, round(y + schritt), m + 5, round(y)), fill=(96, 98, 118), width=1)
        d.line((m - 5, round(y), m + 5, round(y + schritt)), fill=(196, 200, 216), width=1)
    d.rectangle((m - 7, oben, m + 7, oben + 2), fill=(226, 76, 70), outline=(130, 32, 40))
    d.line((m - 6, oben + 1, m + 5, oben + 1), fill=(250, 150, 130))
    d.rectangle((m - 6, h - 2, m + 6, h - 1), fill=(96, 98, 118))
    return im


def kacheln():
    """Eine Reihe je Aussehen, sechs Bilder breit. Reihenfolge wie in hatschi/daten/bilder.json."""
    reihen = [mauer("fliese"), mauer("emaille"), brett("holz"), brett("glas"), mauer("holzwand"), brett("nuss"), leine(), mauer("polster"), brett("latte"), mauer("stein"), brett("bohle"), broesel()]
    im = neu(6 * F, len(reihen) * F)
    for y, reihe in enumerate(reihen):
        for x, k in enumerate(reihe):
            im.alpha_composite(k, (x * F, y * F))
    return im


# --- Kulissen --------------------------------------------------------------------

B, H = 320, 180


def wand(grund, streifen, saat):
    """Große helle Fliesen mit einer farbigen Bordüre."""
    im = neu(B, H, grund + (255,))
    d = ImageDraw.Draw(im)
    fuge, licht = dunkler(grund, 0.93), misch(grund, (255, 255, 255), 0.4)
    for y in range(-4, H, 16):
        for x in range(0, B, 16):
            ton = misch(grund, (255, 255, 255), rausch(x, y, saat) * 0.16)
            d.rectangle((x, y, x + 15, y + 15), fill=ton, outline=None)
            d.line((x, y + 15, x + 15, y + 15), fill=fuge)
            d.line((x + 15, y, x + 15, y + 15), fill=fuge)
            d.line((x + 1, y + 1, x + 4, y + 1), fill=licht)
    for x in range(0, B, 16):
        d.rectangle((x, 76, x + 14, 82), fill=misch(grund, streifen, 0.45))
        d.rectangle((x + 5, 78, x + 9, 80), fill=misch(grund, streifen, 0.75))
    return im


def flasche(d, x, y, farbe, b=10, h=22):
    """Shampoo, Unterkante y."""
    dunkel, hell = dunkler(farbe, 0.6), misch(farbe, (255, 255, 255), 0.5)
    d.rectangle((x, y - h, x + b, y), fill=farbe, outline=dunkel)
    d.line((x + 2, y - h + 2, x + 2, y - 3), fill=hell)
    d.rectangle((x + 2, y - h // 2 - 2, x + b - 1, y - 5), fill=hell)
    d.rectangle((x + b // 2 - 2, y - h - 4, x + b // 2 + 2, y - h), fill=dunkel)


def ente(d, x, y):
    gelb, dunkel = (250, 206, 72), (176, 128, 32)
    d.ellipse((x, y - 8, x + 15, y), fill=gelb, outline=dunkel)
    d.ellipse((x + 8, y - 15, x + 17, y - 6), fill=gelb, outline=dunkel)
    d.rectangle((x + 17, y - 11, x + 19, y - 10), fill=(236, 120, 48))
    d.point((x + 14, y - 12), fill=(40, 30, 40))


def handtuch(d, x, y, farbe, b=34, h=44):
    dunkel, hell = dunkler(farbe, 0.75), misch(farbe, (255, 255, 255), 0.4)
    d.line((x - 6, y, x + b + 6, y), fill=(150, 160, 176))
    d.line((x - 6, y + 1, x + b + 6, y + 1), fill=(110, 120, 138))
    d.rectangle((x, y - 1, x + b, y + h), fill=farbe, outline=dunkel)
    for a in (h - 10, h - 7):
        d.line((x + 1, y + a, x + b - 1, y + a), fill=hell)
    d.line((x + b // 2, y + 2, x + b // 2, y + h - 12), fill=dunkel)
    for a in range(x, x + b, 3):
        d.line((a, y + h, a, y + h + 2), fill=dunkel)


def waschtisch():
    im = wand((206, 228, 226), (112, 176, 196), 1)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((118, 26, 202, 74), 6, fill=(176, 206, 222), outline=(140, 160, 176), width=3)  # Spiegel
    for i in range(3):
        d.line((134 + i * 9, 66, 160 + i * 9, 34), fill=(210, 230, 240), width=2 if i == 1 else 1)
    for x in (128, 160, 192):
        d.ellipse((x - 4, 14, x + 4, 22), fill=(255, 246, 200), outline=(200, 184, 130))
    d.rectangle((96, 122, 224, 130), fill=(240, 246, 250), outline=(150, 166, 184))  # Becken
    d.pieslice((108, 104, 212, 156), 0, 180, fill=(232, 240, 246), outline=(150, 166, 184))
    d.rectangle((148, 154, 172, 176), fill=(222, 232, 240), outline=(150, 166, 184))
    d.rectangle((157, 100, 163, 122), fill=(176, 186, 200), outline=(120, 130, 148))
    d.rectangle((157, 100, 178, 105), fill=(176, 186, 200), outline=(120, 130, 148))
    d.rectangle((103, 108, 113, 122), fill=(236, 160, 150), outline=(170, 100, 96))  # Zahnputzbecher
    d.line((106, 108, 102, 94), fill=(90, 150, 210), width=2)
    d.line((110, 108, 114, 95), fill=(120, 190, 120), width=2)
    flasche(d, 206, 122, (236, 190, 96), 9, 16)
    handtuch(d, 32, 92, (240, 178, 150))
    handtuch(d, 256, 84, (160, 200, 170), 32, 50)
    return im


def wanne():
    im = wand((208, 222, 236), (150, 150, 206), 2)
    d = ImageDraw.Draw(im)
    d.rectangle((128, 18, 192, 66), fill=(188, 220, 240), outline=(150, 160, 180), width=3)  # Fenster
    d.line((160, 20, 160, 64), fill=(150, 160, 180), width=2)
    d.ellipse((168, 26, 180, 38), fill=(255, 244, 196))
    for x, y in ((138, 44), (146, 40), (152, 46)):
        d.ellipse((x - 6, y - 4, x + 6, y + 4), fill=(236, 246, 252))
    d.rectangle((68, 108, 252, 171), fill=(238, 244, 250))  # Wanneninneres
    for y in range(108, 172, 1):
        d.line((68, y, 252, y), fill=misch((244, 248, 252), (206, 220, 234), (y - 108) / 64))
    wasser = (170, 214, 236)
    d.rectangle((68, 150, 252, 171), fill=wasser)
    for x in range(68, 250, 14):
        d.arc((x, 146, x + 14, 154), 0, 180, fill=(240, 250, 254))
    ente(d, 152, 152)
    d.rectangle((84, 88, 90, 112), fill=(176, 186, 200), outline=(130, 140, 158))
    d.rectangle((84, 88, 104, 93), fill=(176, 186, 200), outline=(130, 140, 158))
    for x, f in ((14, (236, 170, 190)), (28, (170, 206, 160))):
        flasche(d, x, 104, f, 10, 22)
    handtuch(d, 278, 60, (196, 180, 226), 28, 46)
    return im


def dusche():
    im = wand((214, 226, 212), (226, 160, 128), 3)
    d = ImageDraw.Draw(im)
    d.rectangle((92, 14, 228, 172), fill=(198, 220, 226))  # Duschkabine
    for y in range(20, 172, 12):
        for x in range(92, 228, 12):
            d.rectangle((x, y, x + 10, y + 10), outline=(182, 208, 216))
    for x in (90, 228):
        d.rectangle((x, 14, x + 3, 172), fill=(170, 182, 196), outline=(134, 146, 164))
    d.line((160, 14, 160, 30), fill=(150, 160, 178), width=4)  # Brausekopf
    d.pieslice((144, 24, 176, 44), 180, 360, fill=(176, 186, 200), outline=(130, 140, 158))
    for i, x in enumerate(range(146, 176, 5)):
        for y in range(38 + i % 2 * 4, 150, 13):
            d.line((x + (x - 160) * (y - 38) // 90, y, x + (x - 160) * (y - 30) // 90, y + 5), fill=(224, 242, 250))
    d.ellipse((146, 166, 174, 174), fill=(150, 164, 180), outline=(118, 130, 150))
    d.rectangle((24, 118, 66, 122), fill=(190, 160, 130), outline=(140, 108, 84))  # Hocker
    for x in (28, 58):
        d.rectangle((x, 122, x + 4, 172), fill=(190, 160, 130), outline=(140, 108, 84))
    ente(d, 34, 118)
    d.rectangle((250, 126, 298, 130), fill=(190, 160, 130), outline=(140, 108, 84))
    for x, f, h in ((254, (240, 150, 130), 24), (268, (130, 180, 220), 30), (283, (236, 200, 110), 20)):
        flasche(d, x, 126, f, 10, h)
    return im


BAEDER = {"waschtisch": waschtisch, "wanne": wanne, "dusche": dusche}


def kulisse(name):
    """Zurückgenommen, damit Figuren und Bretter davor klar bleiben."""
    return dunst(BAEDER[name](), (222, 234, 238), 0.36)


def menue():
    """Titelbild: Der Boden nach dem Baden, das Shampoo ist umgefallen, überall Schaum."""
    im = wand((190, 218, 228), (236, 160, 170), 5)
    im = dunst(im, (214, 230, 238), 0.2)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 148, B, H), fill=(112, 160, 178))
    for x in range(-40, B, 24):
        d.line((x, H, x + 40, 148), fill=(94, 140, 160))
    d.line((0, 148, B, 148), fill=(70, 112, 134))
    d.line((0, 160, B, 160), fill=(94, 140, 160))
    im2 = neu(60, 40)  # umgefallene Flasche
    flasche(ImageDraw.Draw(im2), 6, 34, (240, 120, 128), 15, 26)
    liegt = im2.crop((4, 2, 24, 36)).rotate(-90, expand=True)
    im.alpha_composite(liegt, (143, 143))
    for x, y, r in ((186, 158, 7), (194, 161, 5), (180, 162, 5), (204, 163, 4), (174, 164, 3), (212, 165, 3)):
        im.alpha_composite(schaumball(r), (x - r, y - r))
    for x, y, r in ((36, 66, 8), (276, 58, 11), (18, 112, 6), (300, 108, 7)):
        im.alpha_composite(blase(r, x % 4), (x - r, y - r))
    return im
