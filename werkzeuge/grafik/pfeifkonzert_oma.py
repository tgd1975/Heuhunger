"""Die Oma aus der Küche, dieselbe wie in Saustall!, nur näher. Fläche 80 x 124, sie schaut nach rechts."""
from PIL import ImageDraw
from pfeifkonzert_mittel import SPIEGEL, TINTE, neu

ROCK, ROCK_HELL, ROCK_TIEF = (96, 118, 104), (128, 150, 132), (56, 74, 66)
JACKE, JACKE_HELL, JACKE_TIEF = (150, 84, 130), (186, 116, 164), (96, 50, 86)
HAUT, HAUT_TIEF = (240, 196, 168), (170, 114, 92)
GRAU, GRAU_HELL, GRAU_TIEF = (196, 194, 204), (232, 230, 238), (128, 124, 144)


def _bein(d, x, oben, unten):
    d.rectangle((x, oben, x + 8, unten), fill=(206, 170, 150), outline=(140, 104, 96))


def _patschen(d, x, y):
    """Spitze rechts, Unterkante y."""
    d.rounded_rectangle((x, y - 7, x + 16, y), 3, fill=(188, 76, 66), outline=(118, 42, 42))
    d.line((x + 3, y - 6, x + 10, y - 6), fill=(232, 128, 108))
    d.ellipse((x + 11, y - 9, x + 15, y - 5), fill=(250, 240, 228), outline=(190, 170, 160))


def _rumpf(d, dy=0):
    d.rounded_rectangle((15, 30 + dy, 47, 62 + dy), 11, fill=JACKE, outline=JACKE_TIEF)
    d.line((19, 36 + dy, 18, 56 + dy), fill=JACKE_HELL, width=2)
    for y in range(36 + dy, 60 + dy, 5):  # Zopfmuster
        d.point([(27, y), (28, y + 1), (29, y), (28, y - 1)], fill=JACKE_HELL)
    d.line((20, 60 + dy, 44, 60 + dy), fill=JACKE_TIEF)


def _kopf(im, dy=0, blick="vor"):
    """blick vor: Profil nach rechts. zurueck: sie dreht den Kopf zur Uhr."""
    k = neu(48, 34)
    d = ImageDraw.Draw(k)
    ox, oy = 2, 0
    d.ellipse((20 - ox, 6 - oy, 44 - ox, 31 - oy), fill=HAUT, outline=HAUT_TIEF)
    d.pieslice((16 - ox, 2, 44 - ox, 30), 95, 330, fill=GRAU, outline=GRAU_TIEF)
    d.ellipse((9 - ox, 2, 23 - ox, 16), fill=GRAU, outline=GRAU_TIEF)  # Dutt
    d.line((12 - ox, 5, 16 - ox, 4), fill=GRAU_HELL)
    d.line((24 - ox, 5, 33 - ox, 4), fill=GRAU_HELL)
    d.line((19 - ox, 14, 27 - ox, 8), fill=GRAU_TIEF)
    d.line((20 - ox, 20, 29 - ox, 13), fill=GRAU_TIEF)
    d.rectangle((44 - ox, 18, 46 - ox, 21), fill=HAUT, outline=HAUT_TIEF)  # Nase
    d.rectangle((36 - ox, 14, 43 - ox, 20), fill=(206, 232, 246), outline=TINTE)
    d.line((28 - ox, 16, 36 - ox, 16), fill=TINTE)
    d.rectangle((40 - ox, 16, 41 - ox, 18), fill=TINTE)
    if blick == "zurueck":
        d.line((37 - ox, 25, 42 - ox, 26), fill=(160, 70, 80))
        k = k.transpose(SPIEGEL)
        im.alpha_composite(k, (7, dy))
    else:
        d.line((37 - ox, 26, 42 - ox, 25), fill=(160, 70, 80))
        im.alpha_composite(k, (ox, dy))


def _arm(d, punkte):
    d.line(punkte, fill=JACKE_TIEF, width=10, joint="curve")
    d.line(punkte, fill=JACKE, width=8, joint="curve")
    (x0, y0), (x1, y1) = punkte[0], punkte[1]
    d.line(((x0 + 2, y0 - 2), (x1, y1 - 3)), fill=JACKE_HELL)


def _hand(d, x, y):
    d.ellipse((x, y, x + 9, y + 9), fill=HAUT, outline=HAUT_TIEF)
    d.line((x + 3, y + 2, x + 8, y + 2), fill=HAUT_TIEF)


def _rock(d):
    d.polygon([(19, 58), (45, 58), (52, 106), (12, 106)], fill=ROCK, outline=ROCK_TIEF)
    for x in (22, 29, 36, 42):
        d.line((x, 62, x + (x - 31) // 3, 104), fill=ROCK_HELL if x < 34 else ROCK_TIEF)
    d.line((13, 104, 51, 104), fill=ROCK_TIEF)


def steht(art):
    """geh1, geh2, griff, offen, schaut"""
    im = neu(80, 124)
    d = ImageDraw.Draw(im)
    if art == "geh1":  # Schritt: ein Fuß weit vorn
        _bein(d, 16, 104, 116)
        _patschen(d, 12, 120)
        _bein(d, 41, 104, 118)
        _patschen(d, 39, 122)
    elif art == "geh2":
        _bein(d, 26, 104, 118)
        _patschen(d, 24, 122)
        _bein(d, 33, 104, 114)
        _patschen(d, 33, 118)
    else:
        for x in (22, 36):
            _bein(d, x, 104, 118)
            _patschen(d, x - 2, 122)
    _rock(d)
    _rumpf(d)
    _kopf(im, 0, "zurueck" if art == "schaut" else "vor")
    d = ImageDraw.Draw(im)
    if art == "geh1":
        _arm(d, ((32, 40), (38, 56), (48, 62)))
        _hand(d, 46, 59)
    elif art == "geh2":
        _arm(d, ((30, 40), (26, 56), (24, 66)))
        _hand(d, 20, 64)
    elif art == "offen":  # zieht die Tür ganz auf und schaut hinein
        _arm(d, ((36, 42), (58, 46), (72, 46)))
        _hand(d, 68, 41)
    else:  # die Hand am Griff
        _arm(d, ((36, 42), (54, 50), (70, 40)))
        _hand(d, 67, 33)
    return im


def sitzt():
    """Am Tisch, nach links gedreht: die Knie verschwinden unter der Tischplatte."""
    im = neu(80, 124)
    d = ImageDraw.Draw(im)
    for x in (48, 58):
        _bein(d, x, 102, 118)
        _patschen(d, x - 2, 122)
    d.polygon([(18, 82), (44, 80), (64, 84), (68, 104), (48, 108), (44, 96), (16, 98)], fill=ROCK, outline=ROCK_TIEF)
    d.line((22, 86, 60, 89), fill=ROCK_HELL)
    d.line((48, 96, 52, 106), fill=ROCK_TIEF)
    d.line((58, 90, 62, 104), fill=ROCK_TIEF)
    _rumpf(d, 22)
    _kopf(im, 22)
    d = ImageDraw.Draw(im)
    _arm(d, ((32, 62), (34, 80), (50, 80)))
    _hand(d, 48, 75)
    return im.transpose(SPIEGEL)


def bilder():
    return {"sitzt": sitzt(), **{a: steht(a) for a in ("geh1", "geh2", "griff", "offen", "schaut")}}
