"""Zeichnet die 16 Kacheln jeder Welt. Reihenfolge laut NAMEN, Farben in kachelfarben.json."""
import json
from PIL import ImageDraw
from figuren import h as rausch
from stift import LEER, ORT, dunkler, misch, neu

K = 16
NAMEN = ["boden_oben", "boden_fuellung", "block", "block_oben", "halb", "brett_links", "brett_mitte", "brett_rechts",
         "brett_einzeln", "hohl", "hohl_erkannt", "wasser_oben_a", "wasser_oben_b", "wasser_fuellung", "steg", "loch"]
FARBEN = {w: {n: tuple(c) + (255,) for n, c in f.items()} for w, f in json.loads((ORT / "kachelfarben.json").read_text()).items()}


# --- Bodenfüllungen: müssen an allen vier Seiten nahtlos sein ---

def fuellung_streu(f):
    im = neu(K, K, f["grund"])
    for y in range(K):
        for x in range(K):
            v = rausch(x // 2, y, 11)
            if v > 0.84:
                im.putpixel((x, y), f["hell"])
            elif v < 0.16:
                im.putpixel((x, y), f["tief"])
    return im


def fuellung_decke(f):
    """Fleece: weiche Falten schräg, dazwischen kleine Tupfen."""
    im = neu(K, K, f["grund"])
    for y in range(K):
        for x in range(K):
            v = (x + y) % 16
            if v in (0, 1):
                im.putpixel((x, y), f["tief"])
            elif v == 3:
                im.putpixel((x, y), f["hell"])
    for x, y in ((9, 2), (2, 11), (13, 13)):
        im.putpixel((x, y), f["tupf"])
        im.putpixel((x + 1, y), f["tupf"])
        im.putpixel((x, y + 1), f["tupf"])
        im.putpixel((x + 1, y + 1), f["hell"])
    return im


def fuellung_parkett(f):
    """Fischgrät: Stäbe laufen in der linken Hälfte fallend, rechts steigend."""
    im = neu(K, K, f["grund"])
    for y in range(K):
        for x in range(K):
            v = (y - x) % 8 if x < 8 else (y + x + 1) % 8
            stab = ((y - x) // 8 if x < 8 else (y + x + 1) // 8) % 2
            farbe = f["grund"] if stab else f["hell"]
            if v == 0:
                farbe = f["tief"]
            im.putpixel((x, y), farbe)
    for y in range(K):
        for x in (0, 8):
            if im.getpixel((x, y)) != f["tief"]:
                im.putpixel((x, y), dunkler(f["grund"], 0.88))
    return im


def fuellung_fliesen(f):
    im = neu(K, K, f["grund"])
    d = ImageDraw.Draw(im)
    for x, y, farbe in ((0, 0, f["grund"]), (8, 0, f["hell"]), (0, 8, f["hell"]), (8, 8, f["grund"])):
        d.rectangle((x, y, x + 7, y + 7), fill=farbe)
        d.line((x, y, x + 6, y), fill=misch(farbe, (255, 255, 255), 0.22))
        d.line((x + 7, y, x + 7, y + 7), fill=f["tief"])
        d.line((x, y + 7, x + 7, y + 7), fill=f["tief"])
    return im


def fuellung_erde(f):
    im = neu(K, K, f["grund"])
    for y in range(K):
        for x in range(K):
            v = rausch(x // 2, y // 2, 21)
            if v > 0.86:
                im.putpixel((x, y), f["hell"])
            elif v < 0.16:
                im.putpixel((x, y), f["tief"])
    for x, y in ((3, 4), (11, 10)):
        for a, b, c in ((0, 0, "stein"), (1, 0, "stein"), (2, 0, "hell"), (0, 1, "stein"), (1, 1, "hell"), (2, 1, "tief"), (1, 2, "tief")):
            im.putpixel((x + a, y + b), f[c])
    return im


# --- Oberkanten: Zeile 0 ist der dunkle Umriss ---

def kante_streu(im, f):
    for x in range(K):
        tief = 4 + int(rausch(x // 2, 1, 5) * 3)
        im.putpixel((x, 0), f["umriss"])
        for y in range(1, tief):
            v = rausch(x // 2, y, 6)
            im.putpixel((x, y), f["oben_hell"] if v > 0.45 or y == 1 else f["oben"])
        im.putpixel((x, tief), f["tief"])
    for x, y in ((3, 2), (4, 2), (10, 3), (11, 3), (12, 2)):
        im.putpixel((x, y), f["halm"])


def kante_decke(im, f):
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 15, 0), fill=f["umriss"])
    d.rectangle((0, 1, 15, 1), fill=f["oben_hell"])
    d.rectangle((0, 2, 15, 4), fill=f["oben"])
    for x in range(0, K, 4):
        d.line((x, 3, x + 1, 3), fill=f["naht"])
    d.rectangle((0, 5, 15, 5), fill=f["umriss"])


def kante_parkett(im, f):
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 15, 0), fill=f["umriss"])
    d.rectangle((0, 1, 15, 1), fill=f["oben_hell"])
    d.rectangle((0, 2, 15, 3), fill=f["oben"])
    d.rectangle((0, 4, 15, 4), fill=f["umriss"])
    d.line((7, 1, 7, 3), fill=f["tief"])


def kante_fliesen(im, f):
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 15, 0), fill=f["umriss"])
    d.rectangle((0, 1, 15, 1), fill=f["oben_hell"])
    d.rectangle((0, 2, 15, 4), fill=f["oben"])
    d.rectangle((0, 5, 15, 5), fill=f["umriss"])
    d.line((15, 1, 15, 4), fill=f["tief"])


def kante_wiese(im, f):
    for x in range(K):
        tief = 4 + [0, 1, 3, 2, 0, 1, 2, 0, 1, 3, 1, 0, 2, 3, 1, 0][x]
        im.putpixel((x, 0), f["umriss"])
        for y in range(1, tief):
            im.putpixel((x, y), f["oben_hell"] if y < 3 and rausch(x, y, 4) > 0.25 else f["oben"])
        im.putpixel((x, tief), f["umriss"])


# --- Freistehende Wände: jede Kachel ist ein eigenes Stück mit Licht- und Schattenkante ---

def block_grund(f):
    im = neu(K, K, f["block"])
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 15, 15), outline=f["block_umriss"])
    d.line((1, 1, 14, 1), fill=f["block_hell"])
    d.line((1, 1, 1, 14), fill=f["block_hell"])
    d.line((14, 2, 14, 14), fill=f["block_tief"])
    d.line((2, 14, 14, 14), fill=f["block_tief"])
    return im, d


def block_bohlen(f):
    im, d = block_grund(f)
    d.line((1, 7, 14, 7), fill=f["block_umriss"])
    d.line((1, 8, 13, 8), fill=f["block_hell"])
    for x, y, l in ((4, 4, 5), (8, 11, 4), (3, 12, 3)):
        d.line((x, y, x + l, y), fill=f["block_tief"])
    d.point([(3, 3), (12, 12)], fill=f["block_umriss"])
    return im


def block_latten(f):
    im, d = block_grund(f)
    for x in (5, 10):
        d.line((x, 0, x, 15), fill=f["block_umriss"])
        d.line((x + 1, 1, x + 1, 14), fill=f["block_hell"])
    d.point([(3, 4), (8, 4), (13, 4), (3, 11), (8, 11), (13, 11)], fill=f["block_umriss"])
    return im


def block_kloetzchen(f):
    im, d = block_grund(f)
    d.rectangle((4, 4, 11, 11), outline=f["block_tief"], fill=f["block_hell"])
    d.line((5, 11, 11, 11), fill=f["block_hell"])
    d.line((11, 5, 11, 11), fill=f["block_hell"])
    d.rectangle((6, 6, 9, 9), fill=f["block"])
    return im


def block_kiste(f):
    im, d = block_grund(f)
    d.rectangle((2, 2, 13, 13), fill=f["block_tief"])
    for y in (5, 9):
        d.rectangle((3, y - 2, 12, y), fill=f["block"])
        d.line((3, y - 2, 12, y - 2), fill=f["block_hell"])
    d.rectangle((3, 11, 12, 12), fill=f["block"])
    d.rectangle((2, 2, 3, 13), fill=f["block"])
    d.rectangle((12, 2, 13, 13), fill=f["block"])
    d.point([(2, 3), (13, 3), (2, 12), (13, 12)], fill=f["block_umriss"])
    return im


def block_stein(f):
    im = neu(K, K, f["block_umriss"])
    d = ImageDraw.Draw(im)
    for x1, y1, x2, y2 in ((0, 1, 8, 7), (10, 1, 14, 7), (1, 9, 5, 15), (7, 9, 15, 15)):
        d.rectangle((x1, y1, x2, y2), fill=f["block"])
        d.line((x1, y1, x2, y1), fill=f["block_hell"])
        d.line((x1, y2, x2, y2), fill=f["block_tief"])
    d.point([(3, 4), (12, 5), (4, 12), (10, 11), (13, 13)], fill=f["block_tief"])
    d.point([(5, 3), (9, 12)], fill=f["moos"])
    return im


def deckel(im, f):
    """Oberkante einer Wand: gut sichtbare Trittfläche."""
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 15, 0), fill=f["block_umriss"])
    d.rectangle((0, 1, 15, 1), fill=f["deckel_hell"])
    d.rectangle((0, 2, 15, 3), fill=f["deckel"])
    d.rectangle((0, 4, 15, 4), fill=f["block_umriss"])
    return im


# --- Gemeinsames ---

def halb(block):
    im = neu(K, K)
    im.paste(block.crop((0, 0, 16, 8)), (0, 0))
    ImageDraw.Draw(im).line((0, 7, 15, 7), fill=block.getpixel((0, 15)))
    return im


def brett(f, links, rechts):
    im = neu(K, K)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 15, 3), fill=f["brett"])
    d.line((0, 0, 15, 0), fill=f["brett_umriss"])
    d.line((0, 1, 15, 1), fill=f["brett_hell"])
    d.line((0, 3, 15, 3), fill=f["brett_umriss"])
    for x in (5, 11):
        d.point((x, 2), fill=f["brett_umriss"])
    if links:
        d.line((0, 0, 0, 3), fill=f["brett_umriss"])
    if rechts:
        d.line((15, 0, 15, 3), fill=f["brett_umriss"])
    return im


def steg(f):
    """Ausgefahrener Steg: quer gestreift, damit er nicht mit Brettern verwechselt wird."""
    im = neu(K, K)
    d = ImageDraw.Draw(im)
    for x in range(K):
        farbe = f["steg_hell"] if x % 8 < 4 else f["steg"]
        d.line((x, 1, x, 2), fill=farbe)
    d.line((0, 0, 15, 0), fill=f["umriss"])
    d.line((0, 3, 15, 3), fill=f["umriss"])
    return im


DICKE = [10, 11, 9, 8, 10, 12, 11, 9, 8, 9, 11, 12, 10, 9, 11, 10]  # Unterkante des hohlen Bodens je Spalte


def hohl(boden, f):
    """Nur eine dünne Schicht: etwas eingesunken und blasser, unten ausgefranst, mit feinem Riss."""
    im = neu(K, K)
    for x in range(K):
        for y in range(1, DICKE[x]):
            farbe = boden.getpixel((x, y - 1))
            im.putpixel((x, y), farbe if y == 1 else misch(farbe, f["oben_hell"], 0.22))
        im.putpixel((x, DICKE[x]), f["umriss"])
    for x, y in ((9, 1), (9, 2), (8, 3), (8, 4), (9, 5), (7, 5), (3, 1), (4, 2), (13, 1), (13, 2)):
        im.putpixel((x, y), f["riss"])
    for x, y in ((4, 13), (11, 14)):
        im.putpixel((x, y), f["tief"])
    return im


def hohl_erkannt(boden, f):
    im = boden.copy()
    d = ImageDraw.Draw(im)
    loch = f["riss"]
    d.line([(8, 0), (7, 3), (9, 6), (7, 9), (8, 12), (6, 15)], fill=loch, width=2)
    d.line([(7, 4), (3, 6), (2, 9), (0, 10)], fill=loch)
    d.line([(9, 6), (12, 8), (13, 11), (15, 12)], fill=loch)
    d.line([(12, 0), (11, 2), (13, 4)], fill=loch)
    d.line([(3, 0), (4, 2)], fill=loch)
    d.line([(10, 8), (13, 10)], fill=f["oben_hell"])
    for x, y in ((6, 6), (10, 3), (5, 11), (10, 13)):
        d.point((x, y), fill=f["oben_hell"])
    d.rectangle((6, 0, 9, 1), fill=LEER)
    return im


def wasser(f, phase):
    """phase 0/1 = Oberfläche (4 px unter der Kante), None = Füllung."""
    im = neu(K, K)
    for y in range(4 if phase is not None else 0, K):
        for x in range(K):
            farbe = f["wasser"]
            if phase is not None:
                welle = (x + phase * 4) % 8
                if y == 4:
                    farbe = f["schaum"]
                elif y == 5:
                    farbe = f["schaum"] if welle in (2, 3) else f["wasser_hell"]
                elif y == 6:
                    farbe = f["wasser_hell"]
                elif y == 7 and welle > 4:
                    farbe = f["wasser_hell"]
            im.putpixel((x, y), farbe)
    versatz = (phase or 0) * 4
    for x, y, l in ((2, 11, 3), (10, 14, 3)) if phase is not None else ((3, 3, 4), (11, 8, 3), (5, 13, 3)):
        for i in range(l):
            im.putpixel(((x + i + versatz) % K, y), f["wasser_hell"])
    return im


def loch(block, f):
    im = block.copy()
    d = ImageDraw.Draw(im)
    d.ellipse((3, 3, 12, 12), fill=f["block_umriss"])
    d.ellipse((4, 4, 11, 11), fill=f["riss"])
    d.arc((3, 3, 12, 12), 20, 160, fill=f["block_hell"])
    return im


WELTEN = {
    "gehege": (fuellung_streu, kante_streu, block_bohlen),
    "auslauf": (fuellung_decke, kante_decke, block_latten),
    "kinderzimmer": (fuellung_parkett, kante_parkett, block_kloetzchen),
    "kueche": (fuellung_fliesen, kante_fliesen, block_kiste),
    "garten": (fuellung_erde, kante_wiese, block_stein),
}


def kacheln(welt):
    """Alle 16 Kacheln einer Welt in der Reihenfolge von NAMEN."""
    f = {**FARBEN["alle"], **FARBEN[welt]}
    fuellung, kante, block = WELTEN[welt]
    voll = fuellung(f)
    boden = voll.copy()
    kante(boden, f)
    wand = block(f)
    oben = deckel(wand.copy(), f)
    return [boden, voll, wand, oben, halb(oben), brett(f, True, False), brett(f, False, False), brett(f, False, True),
            brett(f, True, True), hohl(boden, f), hohl_erkannt(boden, f), wasser(f, 0), wasser(f, 1), wasser(f, None),
            steg(f), loch(wand, f)]
