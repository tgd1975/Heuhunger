"""Bilder für Zehn Pfoten: Tastatur, Titel, Tisch, Brief, Salatblätter, Hände und die Heulieferung.

Anordnung der Tasten und Schrift kommen aus zehn-pfoten/daten/, damit Bild und Spiel zusammenpassen.
"""
import json
import random
from pathlib import Path
from PIL import Image, ImageDraw
from figuren import h as rausch
from stift import FARBEN as F, dunkler, heuhaufen, neu, umrande

DATEN = Path(__file__).resolve().parents[2] / "zehn-pfoten" / "daten"
TASTATUR = json.loads((DATEN / "tastatur.json").read_text())
SCHRIFT = json.loads((DATEN / "schrift.json").read_text())["zeichen"]
HEU = [(122, 170, 78), (150, 192, 96), (182, 208, 120), (206, 200, 122), (108, 154, 70)]
BROESEL = [(150, 192, 96), (226, 184, 130), (244, 148, 56), (192, 142, 86)]
HOLZ, HOLZ_HELL, HOLZ_TIEF, HOLZ_STRICH = (202, 154, 96), (224, 180, 122), (158, 112, 66), (110, 74, 46)

BLATTHOEHE = 36

# Kappe: Fläche, Lichtkante oben, Schattenkante unten, Umriss
KAPPEN = {
    "zu": ((168, 156, 150), (184, 172, 164), (134, 122, 122), (74, 64, 74)),
    "frei": ((250, 240, 214), (255, 252, 236), (206, 188, 156), (74, 64, 74)),
    "kennt": ((222, 236, 170), (240, 248, 202), (168, 190, 112), (66, 78, 52)),
    "gut": ((150, 204, 92), (194, 230, 134), (98, 152, 60), (42, 82, 44)),
    "hinweis": ((255, 214, 84), (255, 240, 158), (222, 146, 46), (138, 78, 32)),
    "falsch": ((238, 168, 146), (250, 200, 178), (196, 112, 92), (112, 54, 52)),
}


def schreibe(im, x, y, text, farbe, mal=1):
    """Schreibt in der Tippschrift, x und y sind oben links."""
    d = ImageDraw.Draw(im)
    for z in text:
        for dy, reihe in enumerate(SCHRIFT[z]):
            for dx, p in enumerate(reihe):
                if p == "#":
                    d.rectangle((x + dx * mal, y + dy * mal, x + dx * mal + mal - 1, y + dy * mal + mal - 1), fill=farbe)
        x += (len(SCHRIFT[z][0]) + 1) * mal
    return x


def kappe(d, x, y, b, h, farben):
    """Eine Taste mit abgeschrägten Ecken, Licht von oben."""
    flaeche, licht, schatten, strich = farben
    d.rectangle((x + 1, y, x + b - 2, y + h - 1), fill=strich)
    d.rectangle((x, y + 1, x + b - 1, y + h - 2), fill=strich)
    d.rectangle((x + 1, y + 1, x + b - 2, y + h - 2), fill=schatten)
    d.rectangle((x + 1, y + 1, x + b - 2, y + h - 4), fill=flaeche)
    d.line((x + 2, y + 1, x + b - 3, y + 1), fill=licht)


def tastenfelder():
    """Lage aller Tasten im Gehäuse: Name, x, y, Breite, Höhe."""
    (sx, sy), (_, kh), r = TASTATUR["schritt"], TASTATUR["kappe"], TASTATUR["rand"]
    for zeile, reihe in enumerate(TASTATUR["reihen"]):
        x = reihe["x"]
        for t in reihe["tasten"]:
            name, breit = (t, 1) if isinstance(t, str) else t
            yield name, r + round(x * sx), r + zeile * sy, round(breit * sx) - 1, kh
            x += breit


def tastatur():
    """Die ganze Tastatur einmal je Zustand untereinander. Das Spiel schneidet einzelne Tasten heraus."""
    (sx, sy), r = TASTATUR["schritt"], TASTATUR["rand"]
    b, h = 15 * sx + 2 * r - 1, 5 * sy + 2 * r + 2
    bogen = neu(b, h * len(TASTATUR["zustaende"]))
    for i, zustand in enumerate(TASTATUR["zustaende"]):
        im = neu(b, h)
        d = ImageDraw.Draw(im)
        d.rounded_rectangle((0, 0, b - 1, h - 1), 4, fill=(52, 44, 58))
        d.rounded_rectangle((1, 0, b - 2, h - 4), 4, fill=(96, 86, 104))
        d.line((4, 0, b - 5, 0), fill=(142, 132, 148))
        d.rectangle((r - 1, r - 1, b - r, h - 7), fill=(70, 60, 76))
        for name, x, y, tb, th in tastenfelder():
            kappe(d, x, y, tb, th, KAPPEN[zustand])
            if name in ("f", "j"):  # die kleinen Höcker
                d.line((x + tb // 2 - 2, y + th - 3, x + tb // 2 + 2, y + th - 3), fill=KAPPEN[zustand][3])
        bogen.paste(im, (0, h * i))
    return bogen


def broesel():
    """Brösel und Halme in den Ritzen, liegt über den Tasten."""
    (sx, sy), r = TASTATUR["schritt"], TASTATUR["rand"]
    b, h = 15 * sx + 2 * r - 1, 5 * sy + 2 * r + 2
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    z = random.Random(12)
    for _ in range(70):
        reihe = z.randrange(6)
        x, y = z.randrange(6, b - 6), r - 1 + reihe * sy
        farbe = z.choice(BROESEL)
        d.point((x, y), fill=farbe)
        if z.random() < 0.6:
            d.point((x + 1, y), fill=farbe)
            d.point((x + z.randrange(2), y + 1), fill=dunkler(farbe, 0.8))
    for x, y, lang in ((12, 73, 9), (22, 75, 7), (222, 74, 9), (238, 71, -8), (150, 3, 7), (60, 2, -6), (30, 71, 6)):
        d.line((x, y, x + lang, y - 3), fill=HEU[(x + y) % 5])
        d.line((x + 2, y + 1, x + 2 + lang, y - 1), fill=HEU[(x + y + 2) % 5])
    return im


def titel():
    """ZEHN PFOTEN auf zehn Kappen: oben frei, darunter grün für geschaffte Lektionen."""
    text = "ZEHNPFOTEN"
    im = neu(26 * len(text), 28 * 2)
    d = ImageDraw.Draw(im)
    for reihe, zustand in enumerate(("frei", "gut")):
        for i, z in enumerate(text):
            x, y = i * 26, reihe * 28
            flaeche, licht, schatten, strich = KAPPEN[zustand]
            d.rounded_rectangle((x, y, x + 24, y + 26), 3, fill=strich)
            d.rounded_rectangle((x + 1, y + 1, x + 23, y + 25), 2, fill=schatten)
            d.rounded_rectangle((x + 1, y + 1, x + 23, y + 20), 2, fill=flaeche)
            d.line((x + 3, y + 1, x + 21, y + 1), fill=licht)
            b = len(SCHRIFT[z][0]) * 2
            schreibe(im, x + (25 - b) // 2, y - 1, z, (74, 46, 28), 2)
    return im


def karte():
    """Große Taste für den gesuchten Buchstaben: ruhig, richtig, falsch."""
    im = neu(60 * 3, 58)
    d = ImageDraw.Draw(im)
    for i, zustand in enumerate(("frei", "gut", "falsch")):
        x, (flaeche, licht, schatten, strich) = i * 60, KAPPEN[zustand]
        d.rounded_rectangle((x, 0, x + 58, 57), 5, fill=strich)
        d.rounded_rectangle((x + 1, 1, x + 57, 56), 4, fill=schatten)
        d.rounded_rectangle((x + 1, 1, x + 57, 50), 4, fill=flaeche)
        d.line((x + 5, 1, x + 53, 1), fill=licht)
        d.line((x + 1, 5, x + 1, 46), fill=licht)
    return im


def tisch():
    """Wand und Tischplatte: ruhiger Hintergrund für alles, was mit der Tastatur zu tun hat."""
    im = neu(320, 180, (226, 190, 142))
    d = ImageDraw.Draw(im)
    for y in range(0, 84, 21):
        for yy in range(y, y + 21):
            for x in range(320):
                if rausch(x // 11, yy, 7) > 0.88:
                    im.putpixel((x, yy), (219, 182, 134, 255))
        d.line((0, y, 320, y), fill=(206, 166, 118))
        d.line((0, y + 1, 320, y + 1), fill=(234, 202, 158))
    d.rectangle((0, 84, 320, 180), fill=HOLZ_TIEF)
    d.rectangle((0, 84, 320, 85), fill=(240, 204, 152))
    for i, y in enumerate((86, 107, 131, 157)):
        ende = (106, 130, 156, 180)[i]
        for yy in range(y, ende + 1):
            for x in range(320):
                v = rausch(x // 13, yy, 31 + i)
                if yy < 180:
                    im.putpixel((x, yy), ((184, 132, 82) if v > 0.8 else (170, 120, 74) if v < 0.16 else (177, 126, 78)) + (255,))
        d.line((0, ende, 320, ende), fill=(142, 98, 60))
    z = random.Random(5)
    for _ in range(46):  # verstreute Halme am Tisch
        x, y = z.randrange(320), z.randrange(90, 180)
        if 30 < x < 290 and y > 92:
            continue
        d.line((x, y, x + z.randint(-6, 6), y + z.randint(-2, 2)), fill=z.choice(HEU))
    return im


def papier():
    """Briefpapier, angeknabbert, mit Klebestreifen aus Halmen."""
    b, h = 304, 146
    im = neu(b, h)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, b - 1, h - 1), fill=(255, 250, 232))
    for y in range(h):
        for x in range(b):
            if rausch(x // 5, y, 3) > 0.93:
                im.putpixel((x, y), (250, 242, 218, 255))
    for x, y, r in ((b - 1, 2, 12), (b - 14, -3, 9), (b + 2, 16, 8), (1, h - 1, 9), (12, h + 3, 8)):  # Bissspuren
        d.ellipse((x - r, y - r, x + r, y + r), fill=(0, 0, 0, 0))
    umrande(im, 0.72)
    return im


def blatt(b):
    """Salatblatt als Wortschild: krauser Rand, helle Mitte zum Lesen, Strunk rechts."""
    im = neu(b, BLATTHOEHE)
    d = ImageDraw.Draw(im)
    kraus, tief, mitte, rippe = (118, 182, 70), (84, 148, 56), (206, 232, 150), (240, 250, 214)
    m = BLATTHOEHE // 2
    z = random.Random(b)
    d.rounded_rectangle((5, 8, b - 14, BLATTHOEHE - 9), 8, fill=kraus)
    d.polygon([(b - 24, 7), (b - 8, m - 3), (b - 8, m + 3), (b - 24, BLATTHOEHE - 8)], fill=kraus)
    x = 9
    while x < b - 18:  # Lappen oben und unten, jeder etwas anders
        for unten in (False, True):
            r, hoch = z.choice((5, 6, 6)), z.randrange(3)
            y = BLATTHOEHE - 8 - hoch if unten else 7 + hoch
            d.ellipse((x - r, y - r, x + r, y + r), fill=kraus)
        x += z.choice((8, 9, 10))
    for y in (m - 6, m + 5):
        d.ellipse((1, y - 6, 13, y + 6), fill=kraus)
    umrande(im, 0.5)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((8, 9, b - 17, BLATTHOEHE - 10), 6, fill=mitte)
    for x in range(15, b - 20, 11):  # Adern laufen in den krausen Rand
        d.line((x + 3, 9, x, 5), fill=rippe)
        d.line((x + 3, BLATTHOEHE - 10, x, BLATTHOEHE - 6), fill=rippe)
        d.line((x + 6, 7, x + 5, 5), fill=tief)
        d.line((x + 6, BLATTHOEHE - 8, x + 5, BLATTHOEHE - 6), fill=tief)
    d.polygon([(b - 18, m - 3), (b - 2, m - 2), (b - 2, m + 2), (b - 18, m + 3)], fill=rippe, outline=dunkler(kraus, 0.6))
    d.rectangle((b - 18, m - 2, b - 16, m + 2), fill=mitte)
    return im


def blaetter():
    """Drei Breiten untereinander, damit jedes Wort Platz hat."""
    breiten = json.loads((DATEN / "buehne.json").read_text())["blatt"]["breiten"]
    im = neu(max(breiten), BLATTHOEHE * len(breiten))
    for i, b in enumerate(breiten):
        im.alpha_composite(blatt(b), (0, BLATTHOEHE * i))
    return im


def hand(finger):
    """Linke Hand von oben, ein Finger leuchtet. 0 kleiner Finger bis 4 Daumen, sonst keiner."""
    im = neu(30, 34)
    d = ImageDraw.Draw(im)
    haut = (250, 226, 196)
    glieder = [(1, 11, 5, 22), (7, 5, 11, 20), (13, 2, 17, 20), (19, 5, 23, 20)]
    d.rounded_rectangle((3, 17, 23, 32), 5, fill=haut)
    d.polygon([(20, 22), (26, 16), (29, 19), (22, 30)], fill=haut)
    for x0, y0, x1, y1 in glieder:
        d.rounded_rectangle((x0, y0, x1, y1), 2, fill=haut)
    for x in (6, 12, 18):
        d.line((x, 11, x, 18), fill=(0, 0, 0, 0))
    umrande(im, 0.45)
    d = ImageDraw.Draw(im)
    gold, rot = F["Y"], (190, 104, 30)
    if finger < 4:
        x0, y0, x1, y1 = glieder[finger]
        d.rounded_rectangle((x0, y0, x1, y1 - 2), 2, fill=gold, outline=rot)
    elif finger == 4:
        d.polygon([(21, 22), (26, 16), (29, 19), (23, 27)], fill=gold, outline=rot)
    return im


def haende():
    im = neu(30 * 6, 34)
    for i in range(6):
        im.paste(hand(i), (30 * i, 0))
    return im


def heupost():
    """Kleiner Lieferwagen der Heupost, die Ladefläche übervoll."""
    b, h = 124, 78
    im = neu(b, h)
    im.alpha_composite(heuhaufen(82, 46, HEU, 21, form=0.6), (1, 6))
    d = ImageDraw.Draw(im)
    rot, hell, tief, strich, glas = (206, 74, 58), (236, 116, 88), (158, 48, 48), (84, 30, 38), (168, 214, 226)
    d.rectangle((2, 46, 84, 64), fill=HOLZ, outline=HOLZ_STRICH)  # Ladefläche aus Brettern
    for y in (52, 58):
        d.line((3, y, 83, y), fill=HOLZ_TIEF)
        d.line((3, y + 1, 83, y + 1), fill=HOLZ_HELL)
    for x in (2, 28, 55, 82):
        d.rectangle((x, 42, x + 2, 64), fill=HOLZ_TIEF, outline=HOLZ_STRICH)
    d.rectangle((33, 47, 79, 61), fill=F["S"], outline=HOLZ_STRICH)
    schreibe(im, 36, 48, "HEUPOST", (74, 46, 28))
    d.polygon([(86, 24), (106, 24), (114, 42), (121, 45), (121, 65), (86, 65)], fill=rot, outline=strich)
    d.polygon([(90, 28), (104, 28), (110, 41), (90, 41)], fill=glas, outline=strich)
    d.line((92, 39, 99, 30), fill=(224, 242, 246))
    d.line((87, 25, 105, 25), fill=hell)
    d.line((87, 45, 120, 46), fill=hell)
    d.rectangle((87, 60, 120, 64), fill=tief)
    d.line((90, 49, 95, 49), fill=strich)
    d.rectangle((117, 49, 120, 53), fill=F["Y"], outline=strich)
    d.rectangle((0, 64, 123, 67), fill=(72, 62, 76))
    for x in (12, 92):
        d.ellipse((x, 57, x + 19, 76), fill=F["K"])
        d.ellipse((x + 5, 62, x + 14, 71), fill=F["8"])
        d.ellipse((x + 8, 65, x + 11, 68), fill=F["6"])
    return im


def baue(ziel):
    bilder = {"tastatur": tastatur(), "broesel": broesel(), "titel": titel(), "karte": karte(), "tisch": tisch(),
              "papier": papier(), "blaetter": blaetter(), "haende": haende(), "heupost": heupost()}
    for name, im in bilder.items():
        im.save(ziel / f"pfoten-{name}.png")
