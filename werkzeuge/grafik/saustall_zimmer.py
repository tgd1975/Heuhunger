"""Saustall: das Kinderzimmer mit Stockbett und die Möbel, offen und zu."""
import random
from PIL import Image, ImageDraw
from stift import dunkler, dunst, misch, neu

B, H = 320, 180
KANTE, WAND, BODEN = 46, 146, 180
HOLZ, HOLZ_HELL, HOLZ_TIEF = (206, 158, 104), (232, 194, 142), (150, 104, 64)
WEISS, WEISS_HELL, WEISS_TIEF = (232, 226, 214), (250, 247, 238), (182, 172, 160)


def kasten(d, x0, y0, x1, y1, farbe, hell, tief):
    d.rectangle((x0, y0, x1, y1), fill=farbe, outline=tief)
    d.line((x0 + 1, y0 + 1, x1 - 1, y0 + 1), fill=hell)
    d.line((x0 + 1, y0 + 1, x0 + 1, y1 - 1), fill=hell)


def fenster(d, x, y):
    kasten(d, x, y, x + 52, y + 44, (244, 238, 226), (255, 255, 250), (178, 170, 156))
    for a in (4, 28):
        d.rectangle((x + a, y + 4, x + a + 20, y + 40), fill=(172, 210, 232))
        d.line((x + a + 3, y + 16, x + a + 13, y + 6), fill=(220, 238, 246))
    d.rectangle((x - 3, y + 44, x + 55, y + 47), fill=(236, 228, 212))
    d.line((x - 3, y + 48, x + 55, y + 48), fill=(168, 158, 144))


def bild(d, x, y, b, h, male):
    d.rectangle((x, y, x + b, y + h), fill=(250, 246, 234), outline=(196, 176, 146))
    male(x, y)


def sonne(d):
    def male(x, y):
        d.ellipse((x + 4, y + 4, x + 10, y + 10), fill=(246, 198, 84))
        d.line((x + 2, y + 15, x + 20, y + 15), fill=(126, 176, 104))
        d.line((x + 15, y + 9, x + 15, y + 14), fill=(196, 96, 84))
    return male


def meersau(d):
    def male(x, y):
        d.ellipse((x + 4, y + 6, x + 17, y + 13), fill=(196, 132, 84), outline=(120, 76, 50))
        d.point((x + 14, y + 9), fill=(40, 30, 34))
    return male


def rueckwand():
    """Tapete, Fenster, Zeichnungen und Holzboden, etwas zurückgenommen."""
    im = neu(B, H, (190, 214, 206, 255))
    d = ImageDraw.Draw(im)
    for y in range(6, WAND, 14):
        for x in range((y // 14 % 2) * 10, B, 20):
            d.rectangle((x, y, x + 1, y + 1), fill=(210, 230, 220))
    fenster(d, 96, 60)
    fenster(d, 172, 60)
    bild(d, 58, 70, 22, 18, sonne(d))
    bild(d, 242, 66, 21, 17, meersau(d))
    bild(d, 246, 90, 22, 18, sonne(d))
    d.rectangle((0, WAND - 5, B, WAND), fill=(240, 234, 220))
    d.line((0, WAND, B, WAND), fill=(150, 124, 98))
    d.rectangle((0, WAND + 1, B, H), fill=(200, 156, 112))
    r = random.Random(5)
    y, hoch = WAND + 1, 5
    while y < H:
        d.line((0, y + hoch, B, y + hoch), fill=(178, 134, 94))
        for _ in range(4):
            x = r.randrange(B)
            d.line((x, y, x, y + hoch - 1), fill=(178, 134, 94))
            d.line((x + 6, y + hoch // 2, x + 22, y + hoch // 2), fill=(210, 168, 124))
        y += hoch + 1
        hoch += 1
    return dunst(im, (226, 226, 214), 0.26)


def unterbett(im, x, b):
    """Das untere Bett. Der dunkle Spalt darunter schluckt alles."""
    d = ImageDraw.Draw(im)
    d.rectangle((x, 138, x + b, 154), fill=(44, 34, 44))
    for i in range(3):
        d.line((x, 138 + i, x + b, 138 + i), fill=(30 + i * 5, 22 + i * 4, 32 + i * 4))
    r = random.Random(b)
    for _ in range(max(2, b // 14)):
        a = x + 5 + r.randrange(max(1, b - 12))
        d.point((a, 147), fill=(250, 226, 120))
        d.point((a + 3, 147), fill=(250, 226, 120))
    d.rectangle((x + 2, 118, x + b - 2, 127), fill=(108, 146, 196), outline=(66, 96, 146))
    d.line((x + 3, 119, x + b - 3, 119), fill=(150, 184, 224))
    for a in range(x + 8, x + b - 6, 12):
        d.rectangle((a, 122, a + 2, 124), fill=(236, 214, 130))
    d.rounded_rectangle((x + 4, 112, x + 4 + min(22, b // 3), 120), 3, fill=(250, 246, 236), outline=(178, 170, 168))
    kasten(d, x, 126, x + b, 137, HOLZ, HOLZ_HELL, HOLZ_TIEF)
    for a in (x, x + b - 5):
        kasten(d, a, 110, a + 5, 154, HOLZ, HOLZ_HELL, HOLZ_TIEF)


def gemacht(d):
    """Das obere Bett nach der Woche: Polster und Decke, sonst nichts."""
    d.rectangle((0, 20, B, 30), fill=(108, 146, 196))
    d.line((0, 21, B, 21), fill=(150, 184, 224))
    for x in range(14, B, 24):
        d.rectangle((x, 24, x + 2, 26), fill=(236, 214, 130))
    d.rounded_rectangle((12, 13, 62, 24), 5, fill=(250, 246, 236), outline=(178, 170, 168))
    d.line((18, 16, 44, 16), fill=(255, 255, 252))


def oberbett(im, leer=False):
    """Quer über das ganze Zimmer. Über die Kante kommt alles geflogen."""
    d = ImageDraw.Draw(im)
    d.rectangle((0, 12, B, 30), fill=(150, 172, 172))
    r = random.Random(3)
    farben = [(214, 108, 96), (108, 146, 196), (240, 200, 100), (132, 176, 112), (176, 132, 190), (244, 238, 224)]
    if leer:
        gemacht(d)
    for _ in range(0 if leer else 62):  # ein Berg Zeug, der noch kommt
        g = r.randrange(8, 16)
        x, y = r.randrange(-4, B), 30 - round(g * 0.8) - r.randrange(0, 4)
        f = r.choice(farben)
        d.ellipse((x, y, x + g, y + g * 0.8), fill=dunkler(f, 0.86), outline=dunkler(f, 0.6))
    kasten(d, -2, 28, B + 2, 43, HOLZ, HOLZ_HELL, HOLZ_TIEF)
    for x in range(20, B, 40):
        d.line((x, 30, x, 41), fill=misch(HOLZ, HOLZ_TIEF, 0.4))
        d.point((x + 3, 33), fill=HOLZ_TIEF)
        d.point((x + 3, 39), fill=HOLZ_TIEF)
    d.rectangle((0, 44, B, 45), fill=(96, 68, 48))
    for i in range(4):  # Schatten unter dem Bett
        for x in range(0, B):
            p = im.getpixel((x, 46 + i))
            im.putpixel((x, 46 + i), dunkler(p, 0.76 + i * 0.06))


def pfosten(im):
    d = ImageDraw.Draw(im)
    for x in (0, B - 7):
        kasten(d, x, 12, x + 6, 156, HOLZ, HOLZ_HELL, HOLZ_TIEF)


def klebeband(im):
    """Zu zweit gegeneinander: bis hierher und nicht weiter."""
    d = ImageDraw.Draw(im)
    for y in range(47, H):
        if y > WAND or y % 6 < 4:
            f = (248, 226, 118) if (y // 3) % 2 else (236, 206, 88)
            d.line((158, y, 161, y), fill=f)
            d.point((162, y), fill=(120, 96, 66))


# --- Nacht: finster ist nur die Kulisse -----------------------------------------------

FENSTER = (96, 172)


def finster(im, anteil=(0.36, 0.40, 0.62)):
    """Dunkelt ab und zieht ins Blaue. Durchsichtiges bleibt durchsichtig."""
    r, g, b, a = im.split()
    kanaele = [k.point(lambda v, f=f: round(v * f) + 8) for k, f in zip((r, g, b), anteil)]
    return Image.merge("RGBA", (*kanaele, a))


def mondlicht(im):
    """Nachthimmel in den Fenstern und je ein Lichtfleck, der auf den Boden fällt."""
    d = ImageDraw.Draw(im)
    r = random.Random(9)
    for x in FENSTER:
        for a in (4, 28):
            d.rectangle((x + a, 64, x + a + 20, 100), fill=(54, 70, 128))
            for _ in range(5):
                d.point((x + a + r.randrange(1, 20), 66 + r.randrange(30)), fill=(226, 232, 255))
        d.line((x + 24, 62, x + 24, 102), fill=(150, 152, 176))
    d.ellipse((FENSTER[0] + 30, 68, FENSTER[0] + 40, 78), fill=(250, 246, 210))
    d.ellipse((FENSTER[0] + 34, 66, FENSTER[0] + 44, 76), fill=(54, 70, 128))
    licht = neu(B, H)
    s = ImageDraw.Draw(licht)
    for x in FENSTER:
        s.polygon([(x + 2, 108), (x + 50, 108), (x + 78, H), (x + 18, H)], fill=(190, 208, 255, 46))
        s.polygon([(x + 16, 156), (x + 58, 156), (x + 72, H - 4), (x + 30, H - 4)], fill=(206, 220, 255, 40))
    im.alpha_composite(licht)


def zimmer(bett, zwei, nacht=False, leer=False):
    """bett: x und Breite des unteren Betts. Nachts bleiben das untere Bett und das Klebeband hell. leer: aufgeräumt."""
    im = rueckwand()
    pfosten(im)
    if nacht:
        im = finster(im)
        mondlicht(im)
    unterbett(im, *bett)
    if nacht:
        oben = neu(B, H)
        oben.alpha_composite(im)
        oberbett(oben)
        # Nur das obere Bett nachdunkeln, der Rest ist es schon.
        dunkel = finster(oben, (0.5, 0.52, 0.7))
        im.paste(dunkel.crop((0, 0, B, 50)), (0, 0))
    else:
        oberbett(im, leer)
    if zwei:
        klebeband(im)
    return im


# --- Möbel: Unterkante ist die Bildunterkante ------------------------------------------

def schrank(b, h, offen):
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    kasten(d, 0, 0, b - 1, h - 3, WEISS, WEISS_HELL, WEISS_TIEF)
    d.rectangle((2, h - 3, 4, h - 1), fill=WEISS_TIEF)
    d.rectangle((b - 5, h - 3, b - 3, h - 1), fill=WEISS_TIEF)
    m = b // 2
    if offen:
        d.rectangle((3, 4, b - 4, h - 6), fill=(92, 70, 72))
        for x, f in zip(range(6, b - 7, 5), ((108, 146, 196), (214, 108, 96), (240, 200, 100), (132, 176, 112), (176, 132, 190), (108, 146, 196))):
            d.rectangle((x, 9, x + 3, h // 2 + 2), fill=f)
        d.line((4, 7, b - 5, 7), fill=(200, 196, 200))
        d.rectangle((5, h - 13, b - 6, h - 7), fill=(224, 214, 200))
        for x in (0, b - 4):
            kasten(d, x, 1, x + 3, h - 4, WEISS_HELL, (255, 255, 255), WEISS_TIEF)
    else:
        for x0, x1 in ((3, m - 1), (m + 1, b - 4)):
            d.rectangle((x0, 4, x1, h - 7), outline=(206, 198, 186))
        d.line((m, 2, m, h - 5), fill=WEISS_TIEF)
        for x in (m - 3, m + 3):
            d.rectangle((x, h // 2, x, h // 2 + 3), fill=(214, 150, 70))
    return im


def laden(b, h, offen):
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    f, hell, tief = (126, 172, 150), (170, 208, 186), (74, 116, 100)
    kasten(d, 0, 0, b - 1, h - 1, f, hell, tief)
    hoch = (h - 5) // 3
    for i in range(3):
        y = 3 + i * hoch
        if offen and i == 0:
            d.rectangle((2, y, b - 3, y + hoch - 2), fill=(60, 48, 54))
            for x, s in zip(range(6, b - 6, 5), ((240, 200, 100), (214, 108, 96), (250, 247, 238), (108, 146, 196), (240, 200, 100), (214, 108, 96))):
                d.line((x, y + 1, x + 1, y + 6), fill=s, width=2)
            kasten(d, 1, y + 5, b - 2, y + hoch, hell, (206, 232, 214), tief)
        else:
            kasten(d, 2, y, b - 3, y + hoch - 2, f, hell, tief)
        d.rectangle((b // 2 - 2, y + hoch // 2 + (2 if offen and i == 0 else 0), b // 2 + 2, y + hoch // 2 + (3 if offen and i == 0 else 1)), fill=(244, 206, 104))
    return im


def kuebel(b, h, offen):
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    f, hell, tief = (136, 144, 160), (190, 198, 210), (78, 84, 102)
    oben = h - 24
    for y in range(oben + 4, h):
        ein = round((y - oben - 4) / 20 * 2)
        d.line((ein + 1, y, b - 2 - ein, y), fill=f)
        d.line((ein + 1, y, ein + 1, y), fill=tief)
        d.line((ein + 3, y, ein + 4, y), fill=hell)
        d.line((b - 2 - ein, y, b - 2 - ein, y), fill=tief)
    for y in (oben + 10, oben + 17):
        d.line((3, y, b - 4, y), fill=tief)
    d.line((3, h - 1, b - 4, h - 1), fill=tief)
    if offen:
        d.ellipse((1, oben + 1, b - 2, oben + 7), fill=(46, 40, 50), outline=tief)
        d.polygon([(b - 3, oben + 3), (b - 1, oben + 2), (b - 4, oben - 9), (b - 7, oben - 10)], fill=hell, outline=tief)
    else:
        d.chord((0, oben - 3, b - 1, oben + 9), 180, 360, fill=hell, outline=tief)
        d.line((0, oben + 4, b - 1, oben + 4), fill=tief)
        d.rectangle((b // 2 - 2, oben - 4, b // 2 + 1, oben - 3), fill=tief)
    return im


def kiste(b, h, offen):
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    f, hell, tief = (214, 108, 92), (240, 156, 132), (134, 56, 54)
    oben = h - 20
    if offen:
        kasten(d, 1, oben - 10, b - 2, oben + 2, dunkler(f, 0.8), f, tief)
        d.rectangle((2, oben, b - 3, oben + 5), fill=(52, 36, 44))
        for x, s in ((4, (108, 146, 196)), (11, (240, 200, 100)), (b - 10, (132, 176, 112))):
            d.ellipse((x, oben - 2, x + 6, oben + 5), fill=s, outline=dunkler(s, 0.6))
        kasten(d, 0, oben + 4, b - 1, h - 1, f, hell, tief)
    else:
        kasten(d, 0, oben + 4, b - 1, h - 1, f, hell, tief)
        d.rounded_rectangle((0, oben - 1, b - 1, oben + 6), 3, fill=hell, outline=tief)
    d.rectangle((b // 2 - 2, oben + 5, b // 2 + 2, oben + 9), fill=(244, 206, 104), outline=tief)
    for x in (4, b - 6):
        d.rectangle((x, oben + 11, x + 1, oben + 12), fill=(244, 206, 104))
    return im


MOEBEL = {"kasten": (schrank, 58), "laden": (laden, 36), "kuebel": (kuebel, 34), "kiste": (kiste, 32)}


def menue():
    """Hintergrund für Titel und Auswahl: Nur links und rechts bleibt etwas zu sehen."""
    from saustall_dinge import DINGE
    im = zimmer((110, 100), False)
    for art, x, b in (("kasten", 8, 40), ("laden", 272, 40)):
        male, h = MOEBEL[art]
        im.alpha_composite(male(b, h, art == "kasten"), (x, 154 - h))
    r = random.Random(12)
    # Was erst am Wochenende fliegt, liegt hier nicht herum.
    namen = [n for n in DINGE if n not in ("salatblatt", "gurkenschale", "karottenstueck", "ballon", "einzelsocke")]
    for i in range(34):
        bild = DINGE[namen[i % len(namen)]]
        links = i % 2
        x = r.randrange(4, 62) if links else r.randrange(B - 78, B - 18)
        y = r.randrange(157, 178) - bild.height
        im.alpha_composite(bild, (x, y))
    return im
