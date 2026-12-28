"""Saustall: was vom Bett fällt, der Korb, wer da oben wirft und wer stört."""
import math
from PIL import ImageDraw
from stift import FARBEN as F, dunkler, lade_muster, neu

DINGE = lade_muster("saustall")


def ding(was, b, h):
    """Unten mittig im Feld."""
    bild = DINGE[was]
    im = neu(b, h)
    im.alpha_composite(bild, ((b - bild.width) // 2, h - bild.height))
    return im


def korb(teil, b, h):
    """Geflochtener Korb, hintere Wand oder Vorderseite. Was drin liegt, steckt dazwischen."""
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    if teil == "hinten":
        d.ellipse((0, 0, b - 1, 5), fill=F["1"], outline=dunkler(F["1"], 0.7))
        return im
    for y in range(3, h):
        ein = round((y - 3) / (h - 3) * 2.4)
        for x in range(ein, b - ein):
            hell = (x // 3 + y // 2) % 2
            im.putpixel((x, y), F["4"] if hell else F["3"])
        im.putpixel((ein, y), F["2"])
        im.putpixel((b - 1 - ein, y), F["1"])
    d.line((2, h - 1, b - 3, h - 1), fill=F["1"])
    d.arc((0, 0, b - 1, 5), 0, 180, fill=F["5"])
    d.arc((0, 1, b - 1, 6), 0, 180, fill=F["2"])
    return im


# Haar, Strähne und Ärmel: das Kind, dem das Zimmer gehört, und sein Besuch
KINDER = [
    ((150, 84, 42, 255), (192, 122, 66, 255), (92, 142, 200, 255)),
    ((62, 46, 52, 255), (106, 82, 92, 255), (214, 108, 96, 255)),
]


def werfer(pose, b, h, kind=0):
    """Von dem Kind oben sieht man nur den Schopf und die Hände."""
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    haut, hautrand = (244, 196, 160, 255), (176, 116, 92, 255)
    haar, straehne, aermel = KINDER[kind]
    if pose == "weg":
        return im
    m = b // 2
    hoch = 5 if pose == "schaut" else 2
    d.ellipse((m - 7, hoch, m + 7, hoch + 15), fill=haut, outline=hautrand)
    d.pieslice((m - 8, hoch - 1, m + 8, hoch + 13), 180, 360, fill=haar)
    for x, k in ((-6, 3), (-2, 4), (3, 3), (6, 2)):
        d.polygon([(m + x - 2, hoch + 2), (m + x + 2, hoch + 2), (m + x + 1, hoch - k)], fill=haar)
    d.line((m - 5, hoch + 2, m + 1, hoch + 1), fill=straehne)
    if kind:  # der Besuch trägt zwei Zöpfchen
        for x in (-9, 9):
            d.ellipse((m + x - 2, hoch + 4, m + x + 2, hoch + 9), fill=haar)
    for x in (-3, 3):
        d.rectangle((m + x - 1, hoch + 8, m + x, hoch + 10), fill=F["K"])
    for x in (-10, 10):
        y = h - 5 if pose == "schaut" else 3
        if pose == "wirft":
            d.line((m + x, h - 1, m + x, y + 2), fill=aermel, width=4)
        d.ellipse((m + x - 3, y - 1, m + x + 2, y + 4), fill=haut, outline=hautrand)
    return im


def sitzt(phase, b, h):
    """Das Kind mit der Oma am Telefon, sitzend: Die Beine baumeln unter der Sitzfläche."""
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    haut, hautrand = (244, 196, 160, 255), (176, 116, 92, 255)
    haar, straehne, hemd = KINDER[0]
    hose, hosenrand, schuh = (80, 90, 128, 255), (46, 50, 80, 255), (170, 70, 60, 255)
    m, sitz = b // 2, h - 10
    # Beine, abwechselnd nach vorn gebaumelt
    for x, weit in ((m - 5, phase), (m + 2, 1 - phase)):
        d.rectangle((x, sitz, x + 3, h - 4 + weit), fill=hose, outline=hosenrand)
        d.rectangle((x - 1, h - 3 + weit - 1, x + 3, h - 2 + weit), fill=schuh, outline=dunkler(schuh, 0.6))
    d.rounded_rectangle((m - 7, sitz - 1, m + 6, sitz + 3), 2, fill=hose, outline=hosenrand)
    d.rounded_rectangle((m - 5, 12, m + 4, sitz), 2, fill=hemd, outline=dunkler(hemd, 0.6))
    d.ellipse((m - 7, 1, m + 5, 14), fill=haut, outline=hautrand)
    d.pieslice((m - 8, 0, m + 6, 12), 180, 360, fill=haar)
    for x, k in ((-5, 2), (-1, 3), (3, 2)):
        d.polygon([(m + x - 2, 3), (m + x + 2, 3), (m + x + 1, 3 - k)], fill=haar)
    d.line((m - 6, 3, m - 1, 2), fill=straehne)
    for x in (-4, 0):
        d.point((m + x, 8), fill=F["K"])
    # Der Mund geht auf und zu
    d.rectangle((m - 3, 11, m - 1, 11 + phase), fill=(150, 70, 70, 255))
    # Arm mit Telefon am Ohr
    d.line((m + 4, 16, m + 8, 14), fill=hemd, width=3)
    d.line((m + 8, 14, m + 6, 10), fill=hemd, width=3)
    d.rectangle((m + 4, 5, m + 7, 12), fill=(46, 40, 50, 255))
    d.point((m + 5, 6), fill=(150, 200, 255, 255))
    d.ellipse((m + 4, 9, m + 8, 13), fill=haut, outline=hautrand)
    # Die andere Hand hält sich fest
    d.line((m - 5, 15, m - 8, sitz - 2), fill=hemd, width=3)
    d.ellipse((m - 10, sitz - 3, m - 6, sitz + 1), fill=haut, outline=hautrand)
    if phase:  # und es redet und redet
        for x, y in ((b - 2, 3), (b - 3, 1), (b - 1, 7)):
            d.point((x, y), fill=(255, 250, 220, 255))
    return im


def sauger(phase, b, h):
    """Der Saugroboter von der Seite, fährt nach rechts. Flach, damit man ihm den Sprung darüber glaubt."""
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    rumpf, hell, tief, rand = (92, 98, 118, 255), (168, 176, 196, 255), (58, 60, 78, 255), (34, 30, 40, 255)
    oben = h - 9
    d.rounded_rectangle((1, oben, b - 2, h - 2), 3, fill=rumpf, outline=rand)
    d.line((4, oben + 1, b - 5, oben + 1), fill=hell)
    d.line((2, h - 4, b - 3, h - 4), fill=tief)
    d.rectangle((b - 4, oben + 2, b - 2, h - 3), fill=(232, 236, 244, 255), outline=rand)  # Stoßleiste vorn
    for x in (6, b - 9):  # Räder
        d.rectangle((x, h - 2, x + 3, h - 1), fill=rand)
    # Besen vorn, er dreht sich
    for i, x in enumerate(range(b - 4, b)):
        d.point((x, h - 1 - (i + phase) % 2), fill=(240, 200, 100, 255))
    d.rectangle((b // 2 - 4, oben - 2, b // 2 + 3, oben), fill=tief, outline=rand)
    licht = (255, 96, 80, 255) if phase else (120, 232, 120, 255)
    d.rectangle((b // 2 - 1, oben - 2, b // 2, oben - 1), fill=licht)
    return im


def polster(b, h):
    """Breit, weich und gestreift, mit Zipfeln an den Ecken."""
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    f, hell, tief = (240, 232, 222, 255), (255, 252, 246, 255), (146, 108, 150, 255)
    ecken = [(1, 1), (8, 3), (b // 2, 1), (b - 9, 3), (b - 2, 1), (b - 4, h // 2), (b - 2, h - 2), (b - 9, h - 4),
             (b // 2, h - 2), (8, h - 4), (1, h - 2), (3, h // 2)]
    d.polygon(ecken, fill=f, outline=tief)
    innen = neu(b, h)
    s = ImageDraw.Draw(innen)
    for x in range(6, b - 4, 7):
        s.rectangle((x, 0, x + 2, h), fill=(168, 134, 196, 255))
    maske = neu(b, h)
    ImageDraw.Draw(maske).polygon(ecken, fill=(255, 255, 255, 255))
    for x in range(b):
        for y in range(h):
            if innen.getpixel((x, y))[3] and maske.getpixel((x, y))[3] and im.getpixel((x, y)) == f:
                im.putpixel((x, y), innen.getpixel((x, y)))
    d.line((9, 4, b - 10, 4), fill=hell)
    d.line((5, h // 2, 6, h // 2 - 3), fill=hell)
    d.line((9, h - 5, b - 9, h - 5), fill=(188, 172, 190, 255))
    return im


def stern(b, h, phase):
    """Staubwölkchen beim Landen."""
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    for i in range(5):
        w = math.pi * i / 4
        weit = 3 + phase * 3
        x, y = b / 2 + math.cos(w) * weit, h - 3 - math.sin(w) * weit * 0.5
        r = 2.4 - phase * 0.7
        d.ellipse((x - r, y - r, x + r, y + r), fill=(236, 226, 206, 200 - phase * 50))
    return im
