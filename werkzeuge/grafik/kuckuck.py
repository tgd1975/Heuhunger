"""Kuckuck im Heu: großer Heuhaufen mit sieben Löchern, Köpfe von vorn, Tasten, Titel.

Die Orte der Löcher stehen in kuckuck-im-heu/daten/tastensaetze/, ihre Maße in loecher.json, damit Bild und
Spiel zusammenpassen. Tastensätze mit demselben "heu" teilen sich einen Heuhaufen.
"""
import json
import math
import random
from PIL import Image, ImageDraw
from figuren import C, h as rausch
from heu import GELB, GRUEN, ROSA, TIEF, UMRISS, WEISS, bluete, haufen
from stift import FARBEN as F, ORT, dunkler, misch, neu, rand

SPIEL = ORT.parents[1] / "kuckuck-im-heu" / "daten"
DATEN = json.loads((SPIEL / "loecher.json").read_text())
SAETZE = [json.loads(p.read_text()) for p in sorted((SPIEL / "tastensaetze").glob("*.json"))]
ORTE = {s["heu"]: [t["ort"] for t in s["tasten"].values()] for s in SAETZE}
BREITE, HOEHE = 320, 180
LOCH = DATEN["loch"]["breite"], DATEN["loch"]["hoehe"]
MULDE = DATEN["mulde"]["breite"], DATEN["mulde"]["hoehe"]
KOPF_B, KOPF_H = DATEN["kopf"]["breite"], DATEN["kopf"]["hoehe"]
HOEHLE = [(38, 30, 26), (56, 46, 28), (76, 66, 32)]
BLUETEN = ((20, 134), (252, 132), (290, 92), (14, 96), (152, 90), (92, 84), (236, 156), (56, 128), (290, 150), (116, 128), (36, 158), (196, 84), (262, 166))
LIPPE = 12  # so viele Pixel Heu verdecken den Kopf unter dem Loch


# --- Heuhaufen ---------------------------------------------------------------

def in_ellipse(x, y, mx, my, b, h):
    return ((x + 0.5 - mx) / (b / 2)) ** 2 + ((y + 0.5 - my) / (h / 2)) ** 2 <= 1


def hoehle(im, mx, my, mass=LOCH):
    """Dunkles Inneres, unten eine Spur heller, mit einzelnen Halmen an der Rückwand."""
    b, h = mass
    for y in range(my - h // 2, my + h // 2):
        for x in range(mx - b // 2, mx + b // 2):
            if in_ellipse(x, y, mx, my, b, h):
                tief = (y - my) / (h / 2) + (rausch(x // 3, y, mx) - 0.5) * 0.7
                im.putpixel((x, y), HOEHLE[0 if tief < 0.1 else 1 if tief < 0.75 else 2] + (255,))


def kranz(im, mx, my, saat, von, bis, anzahl, mass=LOCH):
    """Halme rund ums Loch, wie ein Nest geflochten. Winkel in Grad, 0 ist rechts, 90 unten."""
    r, d = random.Random(saat), ImageDraw.Draw(im)
    b, h = mass
    for i in range(anzahl):
        w = math.radians(von + (bis - von) * (i + r.random()) / anzahl)
        weit = r.uniform(0.98, 1.16)
        x, y = mx + math.cos(w) * b / 2 * weit, my + math.sin(w) * h / 2 * weit
        lauf = math.atan2(math.cos(w) * h, -math.sin(w) * b) + r.uniform(-0.35, 0.35)
        lang = r.uniform(4, 8)
        dx, dy = math.cos(lauf) * lang / 2, math.sin(lauf) * lang / 2
        licht = -math.cos(w) * 0.5 - math.sin(w) * 0.7 + r.uniform(-0.4, 0.4)
        farbe = r.choice(GRUEN[1:]) if r.random() < 0.18 else GELB[3 if licht > 0.3 else 2 if licht > -0.45 else 1]
        halm = (round(x - dx), round(y - dy), round(x + dx), round(y + dy))
        d.line((halm[0], halm[1] + 1, halm[2], halm[3] + 1), fill=TIEF)
        d.line(halm, fill=farbe)


def beruhigt(im):
    """Rückt alle Halme zur Grundfarbe hin, damit die Köpfe auffallen und nicht das Heu."""
    for y in range(im.height):
        for x in range(im.width):
            p = im.getpixel((x, y))
            if p[3] and p[:3] != UMRISS:
                im.putpixel((x, y), misch(p, (190, 190, 78), 0.36))
    return im


def kruemel(im):
    """Lose Halme am Fuß des Haufens, damit er nicht wie abgeschnitten dasteht."""
    r, d = random.Random(9), ImageDraw.Draw(im)
    for _ in range(90):
        x, y = r.uniform(2, 306), r.uniform(172, 178)
        halm = (round(x), round(y), round(x + r.choice((-1, 1)) * r.uniform(3, 7)), round(y + r.uniform(-1.5, 1.5)))
        d.line((halm[0], halm[1] + 1, halm[2], halm[3] + 1), fill=TIEF)
        d.line(halm, fill=r.choice(GELB[1:3] + GRUEN[1:]))


def huegel(art):
    """Der Haufen ohne Löcher: einer für die linke Hand, oder zwei nebeneinander für beide Hände."""
    im = neu(BREITE, HOEHE)
    laengen = (3, 4, 5, 6, 7)
    if art == "links":
        im.alpha_composite(beruhigt(haufen(312, 160, 21, 10, 74, laengen, 2.9, 7, 0.17)), (0, 16))
    else:
        im.alpha_composite(beruhigt(haufen(196, 154, 22, 10, 50, laengen, 3.4, 6, 0.17)), (0, 22))
        im.alpha_composite(beruhigt(haufen(196, 160, 23, 10, 50, laengen, 2.7, 6, 0.17)), (122, 16))
    return im


def heuhaufen(art):
    im = huegel(art)
    kruemel(im)
    frei = [(x, y) for x, y in BLUETEN if all(not in_ellipse(x, y, mx, my + 8, 66, 66) for mx, my in ORTE[art])]
    for i, (x, y) in enumerate(frei):
        bluete(im, x, y, ROSA if i % 3 == 1 else WEISS)
    for i, (mx, my) in enumerate(ORTE[art]):
        hoehle(im, mx, my)
        kranz(im, mx, my, 40 + i, 150, 390, 70)
    return im


def lippe(im, heu, mx, my, saat, mass=LOCH, anzahl=62):
    """Das Heu unter einem Loch."""
    b, h = mass
    for x in range(mx - b // 2 - 2, mx + b // 2 + 2):
        for y in range(my, min(im.height, my + h // 2 + LIPPE)):
            if not in_ellipse(x, y, mx, my, b, h):
                im.putpixel((x, y), heu.getpixel((x, y)))
    kranz(im, mx, my, saat, 8, 172, anzahl, mass)


def lippen(art, heu):
    """Nur das Heu unter den Löchern. Liegt im Spiel vor den Köpfen."""
    im = neu(BREITE, HOEHE)
    for i, (mx, my) in enumerate(ORTE[art]):
        lippe(im, heu, mx, my, 60 + i)
    return im


def mulde():
    """Die breite Mulde am Fuß des Haufens für die Leertaste, hinten und vorne getrennt. Mitte des Bildes ist ihre Mitte."""
    b, h = MULDE[0] + 20, MULDE[1] + 22
    hinten, vorne = neu(b, h), neu(b, h)
    heu = huegel("links").crop((100, 100, 100 + b, 100 + h))
    hoehle(hinten, b // 2, h // 2, MULDE)
    kranz(hinten, b // 2, h // 2, 81, 170, 370, 80, MULDE)
    lippe(vorne, heu, b // 2, h // 2, 82, MULDE, 90)
    return hinten, vorne


# --- Köpfe von vorn ----------------------------------------------------------

def fell_muffin(u, v, x, y):
    """Schwarz und rotbraun, weiße Schnauze, weißer Wirbel."""
    u += (rausch(x // 2, y // 2, 3) - 0.5) * 0.1
    if v < -0.78 and abs(u) < 0.2 - (v + 1.1) * 0.3 or abs(u) < 0.1 + (v + 0.1) * 0.5 and v > -0.1:
        return C["wht"]
    if u > 0.62 or (u < -0.5 and v > 0.25):
        return C["rust"]
    if v < -0.45 and -0.6 < u < -0.2:
        return C["rust2"]
    return C["blk2"] if v < -0.3 and u < 0.2 else C["blk"]


def fell_brownie(u, v, x, y):
    """Beige und graubraun gesprenkelt."""
    u += (rausch(x // 2, y // 2, 5) - 0.5) * 0.1
    grau = C["agu2"] if rausch(x, y, 1) > 0.66 else C["agu"]
    if abs(u) < 0.12 and v < 0.3:
        return C["bei2"]
    if u < -0.2 and v < 0.3 or u > 0.6 and v > -0.2:
        return grau
    return C["bei2"] if v < -0.35 else C["bei"]


FELL = {"muffin": fell_muffin, "brownie": fell_brownie}
OHR = {"muffin": ((96, 50, 34), C["rust"]), "brownie": (C["agu"], C["pink"])}
AUGEN = ((10, 14), (27, 14))
BACKEN = {"kauen": (18.8, 0), "kauen2": (17.2, 1), "froh": (18, 0)}


def kopfform(backe):
    """Schmaler Scheitel, breite Backen, darunter der Hals."""
    menge = {}
    for y in range(KOPF_H):
        for x in range(KOPF_B):
            u, v = x + 0.5 - 20, y + 0.5
            if (u / 14.6) ** 2 + ((v - 14) / 12.5) ** 2 <= 1 or (u / backe) ** 2 + ((v - 20.5) / 11) ** 2 <= 1 or v > 24 and abs(u) < 15 + (v - 24) * 0.25:
                menge[x, y] = (u / 17, (v - 16) / 14)
    return menge


def ohr(im, links, farben):
    """Hängende Ohren, wie Blütenblätter."""
    form = ["..ooo...", ".oeeeo..", "oeeeeeo.", "oeeeeeeo", ".oeeeeeo", ".oeeeeeo", "..oeeeo.", "...ooo.."]
    for y, zeile in enumerate(form):
        for x, z in enumerate(zeile):
            if z != ".":
                im.putpixel((7 - x if links else 32 + x, 4 + y), farben[z == "e"] + (255,))


def auge(d, x, y, wer, art):
    hof = C["bei2"] if wer == "brownie" else C["agu"]
    d.ellipse((x - 1, y - 1, x + 4, y + 4), fill=hof)
    if art == "zu":  # zufriedene Bögen
        d.line((x, y + 2, x + 1, y + 1), fill=C["eye"] if wer == "brownie" else C["bei2"])
        d.line((x + 2, y + 1, x + 3, y + 2), fill=C["eye"] if wer == "brownie" else C["bei2"])
        return
    if art == "blinzeln":
        d.line((x, y + 2, x + 3, y + 2), fill=C["eye"])
        return
    d.rectangle((x, y, x + 3, y + 3), fill=C["eye"])
    d.rectangle((x, y, x + 1, y + 1), fill=C["shine"])
    d.point((x + 3, y + 3), fill=C["agu2"])


def schnauze(im, y, offen):
    d = ImageDraw.Draw(im)
    d.ellipse((12, y, 27, y + 12), fill=C["wht"])
    d.arc((12, y, 27, y + 12), 20, 160, fill=C["wht2"])
    d.rectangle((17, y + 1, 22, y + 2), fill=C["pink"])
    d.rectangle((18, y + 3, 21, y + 3), fill=C["pinkd"])
    for x in (18, 21):
        d.point((x, y + 2), fill=C["pinkd"])
    d.line((19, y + 4, 19, y + 6), fill=C["pinkd"])
    d.line((20, y + 4, 20, y + 6), fill=C["pinkd"])
    if offen:
        d.rectangle((18, y + 7, 21, y + 9), fill=(120, 54, 60))
        d.rectangle((19, y + 7, 20, y + 8), fill=C["wht"])
    else:
        d.line((16, y + 7, 18, y + 7), fill=C["pinkd"])
        d.line((21, y + 7, 23, y + 7), fill=C["pinkd"])
    for x in (14, 25):  # Schnurrhaaransatz
        d.point([(x, y + 5), (x, y + 7)], fill=C["wht2"])


def kopf(wer, pose):
    """Ein Kopf von vorn, unten offen: Das Heu verdeckt den Hals."""
    im = neu(KOPF_B, KOPF_H)
    backe, tiefer = BACKEN.get(pose, (17.4, 0))
    menge = kopfform(backe)
    for (x, y), (u, v) in menge.items():
        farbe = FELL[wer](u, v, x, y)
        licht = -0.45 * u - 0.8 * v
        if y < KOPF_H - 1 and rand(menge, x, y) and any((x + a, y + b) not in menge for a, b in ((1, 0), (-1, 0), (0, -1))):
            farbe = (186, 170, 168) if farbe == C["wht"] else dunkler(farbe, 0.6)
        elif licht < -0.75:
            farbe = dunkler(farbe, 0.84)
        elif licht > 0.62:
            farbe = misch(farbe, (255, 255, 255), 0.12)
        im.putpixel((x, y), tuple(farbe[:3]) + (255,))
    for links in (True, False):
        ohr(im, links, OHR[wer])
    d = ImageDraw.Draw(im)
    for x, y in AUGEN:
        auge(d, x, y, wer, {"froh": "zu", "kauen": "zu", "kauen2": "zu", "blinzeln": "blinzeln"}.get(pose, "offen"))
    schnauze(im, 18 + tiefer, pose == "kauen2")
    if pose in ("kauen", "kauen2"):  # Salatrest im Mund
        y = 25 + tiefer
        d.line((21, y + 1, 26, y + 3), fill=F["b"])
        d.line((22, y, 27, y + 2), fill=F["d"])
    return im


def nase(wer, hoch):
    """Nur die Schnauze schnuppert nach oben über den Lochrand."""
    im = neu(KOPF_B, KOPF_H)
    menge = {(x, y) for y in range(KOPF_H) for x in range(KOPF_B)
             if ((x + 0.5 - 20) / 11) ** 2 + ((y + 0.5 - 14) / (11 + hoch)) ** 2 <= 1 or y > 14 and abs(x + 0.5 - 20) < 11 + (y - 14) * 0.2}
    for x, y in menge:
        u = (x + 0.5 - 20) / 11
        farbe = C["wht"] if abs(u) < 0.62 else FELL[wer](u, 0.4, x, y)
        if any((x + a, y + b) not in menge for a, b in ((1, 0), (-1, 0), (0, -1))):
            farbe = (186, 170, 168) if farbe == C["wht"] else dunkler(farbe, 0.6)
        im.putpixel((x, y), tuple(farbe[:3]) + (255,))
    d = ImageDraw.Draw(im)
    y = 5 - hoch
    d.rectangle((17, y, 22, y + 2), fill=C["pink"])
    d.rectangle((18, y + 3, 21, y + 3), fill=C["pinkd"])
    d.point([(17, y + 1), (22, y + 1)], fill=C["pinkd"])
    d.line((19, y + 4, 19, y + 7), fill=C["pinkd"])
    d.line((20, y + 4, 20, y + 7), fill=C["pinkd"])
    d.line((16, y + 8, 18, y + 8), fill=C["pinkd"])
    d.line((21, y + 8, 23, y + 8), fill=C["pinkd"])
    for seite in (-1, 1):  # Schnurrhaare
        for hub in (0, 3):
            x = 19.5 + seite * 9
            d.line((round(x), y + 5 + hub, round(x + seite * 7), y + 3 + hub * 2 - hoch), fill=C["wht2"])
    return im


# --- Saugroboter -------------------------------------------------------------

def roboter(pose):
    """Eckig, grau und blinkend: Der schaut nur, der kriegt nichts."""
    im = neu(KOPF_B, KOPF_H)
    d = ImageDraw.Draw(im)
    strich, tief, grund, licht, glanz = F["6"], (92, 98, 114), F["7"], F["8"], F["9"]
    d.rectangle((9, 24, 30, 33), fill=tief, outline=strich)  # Hals mit Rippen
    for y in (27, 30, 33):
        d.line((10, y, 29, y), fill=strich)
    d.line((19, 1, 19, 6), fill=strich)
    d.line((20, 1, 20, 6), fill=strich)
    d.rectangle((18, 0, 21, 2), fill=F["w"] if pose != "satt" else F["G"], outline=F["v"] if pose != "satt" else F["g"])
    d.rectangle((4, 6, 35, 24), fill=grund, outline=strich)
    for x, y in ((4, 6), (35, 6), (4, 24), (35, 24)):
        im.putpixel((x, y), (0, 0, 0, 0))
    d.rectangle((5, 7, 34, 9), fill=licht)
    d.line((6, 7, 33, 7), fill=glanz)
    d.rectangle((5, 21, 34, 23), fill=tief)
    d.rectangle((8, 10, 31, 17), fill=(30, 34, 48), outline=strich)  # Sichtfenster
    an, aus = F["i"], F["h"]
    for x in (11, 24):
        if pose == "blinzeln":
            d.rectangle((x, 14, x + 4, 14), fill=an)
        elif pose in ("saugen", "saugen2", "satt"):  # vergnügt
            d.line((x, 14, x + 2, 12), fill=an)
            d.line((x + 2, 12, x + 4, 14), fill=an)
        else:
            d.rectangle((x, 12, x + 4, 15), fill=an)
            d.rectangle((x, 12, x + 1, 13), fill=F["W"])
            d.line((x, 15, x + 4, 15), fill=aus)
    if pose.startswith("saugen"):
        weit = 1 if pose == "saugen" else 0
        d.rectangle((11 - weit, 18, 28 + weit, 24 + weit), fill=(30, 34, 48), outline=strich)
        d.line((13, 19 + weit, 26, 19 + weit), fill=F["b"])
        d.line((15, 21, 24, 21), fill=F["d"])
    elif pose == "satt":
        d.rectangle((13, 19, 26, 21), fill=(30, 34, 48))
        d.line((17, 20, 21, 20), fill=F["d"])
    else:
        d.rectangle((13, 19, 26, 21), fill=(30, 34, 48))
        for x in range(14, 27, 3):
            d.line((x, 19, x, 21), fill=licht)
    for x in (2, 36):  # Bürsten
        for y in (16, 18, 20, 22):
            d.line((x, y, x + 1, y + (x > 20)), fill=F["y"])
    return im


# --- Tasten ------------------------------------------------------------------

def taste(mass, oben, licht, kante, tiefer):
    """Eine Taste von schräg oben. `tiefer`: gedrückt."""
    b, h = mass
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 2 + tiefer, b - 1, h - 1), fill=kante)
    d.rectangle((1, tiefer, b - 2, h - 2), fill=kante)
    d.rectangle((1, 1 + tiefer, b - 2, h - (5 if h > 15 else 4) + tiefer), fill=oben)
    d.line((2, 1 + tiefer, b - 3, 1 + tiefer), fill=licht)
    for x, y in ((0, 2 + tiefer), (b - 1, 2 + tiefer), (0, h - 1), (b - 1, h - 1), (1, tiefer), (b - 2, tiefer)):
        im.putpixel((x, y), (0, 0, 0, 0))
    return im


def tasten(mass):
    """Ruhe, gedrückt, richtig, halten."""
    tief = 2 if mass[1] > 15 else 1
    return [
        taste(mass, (246, 240, 230), (255, 255, 255), (112, 78, 56), 0),
        taste(mass, (226, 214, 200), (240, 232, 220), (112, 78, 56), tief),
        taste(mass, F["d"], F["f"], F["a"], tief),
        taste(mass, F["Y"], (255, 240, 170), F["Z"], 0),
    ]


# --- Titel aus Heu -----------------------------------------------------------

BUCHSTABEN = {
    "K": ("#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"),
    "U": ("#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."),
    "C": (".####", "#....", "#....", "#....", "#....", "#....", ".####"),
    "I": ("###", ".#.", ".#.", ".#.", ".#.", ".#.", "###"),
    "M": ("#.....#", "##...##", "#.#.#.#", "#..#..#", "#.....#", "#.....#", "#.....#"),
    "H": ("#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"),
    "E": ("#####", "#....", "#....", "####.", "#....", "#....", "#####"),
    "S": (".####", "#....", "#....", ".###.", "....#", "....#", "####."),
    "T": ("#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."),
    "B": ("####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."),
    "Z": ("#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"),
    "!": ("#", "#", "#", "#", "#", ".", "#"),
}
STRICH = 3  # so dick ist ein Buchstabenstrich


def titel(text):
    """Buchstaben aus frischem Heu mit dunklem Rand und ein paar abstehenden Halmen."""
    breiten = [2 * STRICH + 1 if z == " " else len(BUCHSTABEN[z][0]) * STRICH + 4 for z in text]
    im = neu(sum(breiten) + 8, 7 * STRICH + 10)
    r, d = random.Random(12), ImageDraw.Draw(im)
    x0 = 5
    for z, b in zip(text, breiten):
        zellen = [(x, y) for y, zeile in enumerate(BUCHSTABEN.get(z, ())) for x, c in enumerate(zeile) if c == "#"]
        punkte = [(x0 + x * STRICH + i, 4 + y * STRICH + j) for x, y in zellen for i in range(STRICH) for j in range(STRICH)]
        for x, y in punkte:
            im.putpixel((x, y), r.choice(GELB[2:] + GELB[2:] + GRUEN[2:]) + (255,))
        for x, y in r.sample(punkte, len(punkte) // 9):
            d.line((x, y, x + r.choice((-2, 2, 3)), y + r.choice((-1, 0, 1))), fill=r.choice(GELB[1:3] + GRUEN[1:]))
        x0 += b
    menge = {(x, y) for y in range(im.height) for x in range(im.width) if im.getpixel((x, y))[3]}
    for y in range(im.height):
        for x in range(im.width):
            nah = any((x + a, y + b) in menge for a in (-1, 0, 1) for b in (-2, -1, 0, 1))
            if (x, y) not in menge and nah:
                im.putpixel((x, y), (62, 56, 28, 255))
    return im


def bilder(bogen):
    """Alles, was nach public/grafik/kuckuck-*.png kommt."""
    posen = DATEN["kopf"]["posen"]
    ersatz = {nr: name for name, nr in DATEN["roboterposen"].items()}
    tiere = {w: [nase(w, p == "nase2") if p.startswith("nase") else kopf(w, p) for p in posen] for w in ("muffin", "brownie")}
    hinten, vorne = mulde()
    alle = {
        "titel": titel("KUCKUCK IM HEU"),
        "mulde": hinten,
        "mulde-lippe": vorne,
        "muffin": bogen(tiere["muffin"], KOPF_B, KOPF_H),
        "brownie": bogen(tiere["brownie"], KOPF_B, KOPF_H),
        "roboter": bogen([roboter(ersatz.get(i, "schauen")) for i in range(len(posen))], KOPF_B, KOPF_H),
    }
    for art in ORTE:
        alle[f"haufen-{art}"] = heuhaufen(art)
        alle[f"lippen-{art}"] = lippen(art, alle[f"haufen-{art}"])
    for name, k in DATEN["kappen"].items():
        mass = k["breite"], k["hoehe"]
        alle[f"taste-{name}"] = bogen(tasten(mass), *mass)
    return alle
