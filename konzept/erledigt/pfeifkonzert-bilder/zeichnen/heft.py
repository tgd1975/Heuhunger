"""Das offene Pfeifheft über dem Keller und die Leiste, wie sie mit dem Gamepad ausschaut."""
from PIL import ImageDraw
from mittel import B, CREME, GOLD, H, TINTE, TOENE, beleuchte, leiste, neu, schatten, schreibe, setze
from keller_garten import FARBEN, WARM, amt, dunkler, held

BRAUN, BLASS = (150, 128, 112), (206, 190, 170)
ZEILEN = (("AUF", "CEDE", "ZU", True), ("HELL", "DDEC", "FINSTER", True), ("LEICHT", "DCED", "SCHWER", False))


def toene(im, x, y, melodie):
    """Vier Töne, je höher, desto weiter oben. Ohne Melodie vier leere Kasterl."""
    d = ImageDraw.Draw(im)
    for i in range(4):
        z = melodie[i] if melodie else ""
        hoch = TOENE.index(z) if z else 0
        k = (x + i * 12, y + 5 - hoch * 2, x + i * 12 + 9, y + 15 - hoch * 2)
        d.rounded_rectangle(k, 1, fill=GOLD[2] if z else (240, 228, 204), outline=GOLD[0] if z else BLASS)
        if z:
            schreibe(im, k[0] + 5, k[1] + 3, z, GOLD[0], mitte=True)


def tuer(d, x, y, offen):
    d.rectangle((x + 4, y, x + 18, y + 18), fill=(44, 34, 52) if offen else (166, 112, 74), outline=TINTE)
    if offen:
        d.polygon([(x + 4, y), (x - 1, y + 3), (x - 1, y + 21), (x + 4, y + 18)], fill=(166, 112, 74), outline=TINTE)
    else:
        d.point((x + 7, y + 10), fill=GOLD[2])
        d.rectangle((x + 7, y + 3, x + 15, y + 7), outline=(120, 78, 56))


def lampe(d, x, y, an):
    d.line((x + 11, y, x + 11, y + 4), fill=TINTE)
    if an:
        for a, b, c, e in ((2, 14, 5, 13), (20, 14, 17, 13), (5, 19, 7, 17), (17, 19, 15, 17), (11, 21, 11, 18)):
            d.line((x + a, y + b, x + c, y + e), fill=(226, 160, 60))
    d.polygon([(x + 4, y + 10), (x + 18, y + 10), (x + 14, y + 4), (x + 8, y + 4)], fill=(74, 158, 96), outline=(36, 76, 60))
    d.ellipse((x + 8, y + 9, x + 14, y + 15), fill=(255, 230, 130) if an else (120, 116, 130), outline=TINTE)


def akten(d, x, y):
    for i in range(4):
        d.rectangle((x + 3 + i % 2 * 2, y + 1 + i * 4, x + 16 + i % 2 * 2, y + 3 + i * 4), fill=FARBEN[i], outline=dunkler(FARBEN[i], 0.55))
    d.line((x + 2, y + 20, x + 19, y + 20), fill=BLASS)


def pfeifheft():
    im = amt([(72, 30, 190, (1, 0.82, 0.5), 0.9)])
    setze(im, held("muffin", "maennchen"), 60, 148, schattig=26)
    im = beleuchte(im, (0.42, 0.4, 0.5))
    d = ImageDraw.Draw(im)
    d.rectangle((22, 8, 298, 145), fill=(92, 58, 92), outline=(30, 20, 34))
    for i, x in enumerate((26, 161)):
        d.rectangle((x, 6, x + 133, 141), fill=CREME, outline=BRAUN)
        d.line((x + 133 * (1 - i), 7, x + 133 * (1 - i), 140), fill=BLASS)
        d.line((x + 132 - 131 * i, 7, x + 132 - 131 * i, 140), fill=(230, 216, 194))
        schreibe(im, x + 67, 12, ("VORWÄRTS", "RÜCKWÄRTS")[i], (150, 70, 60), mitte=True)
        for z in range(3):
            d.line((x + 8, 49 + z * 27, x + 125, 49 + z * 27), fill=(226, 210, 188))
    for z, (vor, melodie, zurueck, kennt) in enumerate(ZEILEN):
        y = 27 + z * 27
        schreibe(im, 33, y + 8, vor, TINTE)
        toene(im, 73, y, melodie)
        (lambda: tuer(d, 130, y - 1, True), lambda: lampe(d, 130, y - 2, True), lambda: akten(d, 130, y - 1))[z]()
        if kennt:
            schreibe(im, 168, y + 8, zurueck, TINTE)
            toene(im, 211, y, melodie[::-1])
            (lambda: tuer(d, 267, y - 1, False), lambda: lampe(d, 267, y - 2, False))[z]()
        else:
            schreibe(im, 168, y + 8, "?", BRAUN)
            toene(im, 211, y, "")
    schreibe(im, 92, 128, "▼ WEITER", BRAUN, mitte=True)
    # ganz hinten, zugeklebt
    d.rectangle((168, 124, 288, 136), fill=(236, 206, 150), outline=(176, 132, 84))
    schreibe(im, 228, 128, "NUR WENN ES SEIN MUSS", (132, 84, 56), mitte=True)
    leiste(im, {0, 1, 2}, "DE", "", {2}, offen=True)
    return im


def leiste_gamepad():
    im = neu(B, H)
    leiste(im, {0, 1, 2, 3, 4}, "GD", "", {1}, pad=True)
    return im.crop((0, H - 30, B, H))
