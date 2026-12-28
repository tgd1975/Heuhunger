"""Hatschi: legt alle Bilder des Blasenspiels zusammen. Größen und Reihenfolgen kommen aus hatschi/daten/bilder.json."""
import json
from PIL import Image, ImageDraw
from figuren import draw
from hatschi_bad import BAEDER, feder, kacheln, kulisse, menue
from hatschi_blasen import blase, platzer, schaumball
from hatschi_dinge import fundstueck, inhalt, tuer
from hatschi_figuren import HAUBE, figur, lurch, roboter
from hatschi_karte import karte
from hatschi_keller import KELLER, abspann, trommel
from hatschi_oberlurch import oberlurch
from hatschi_sofa import SOFA
from hatschi_socken import NEUE, koenig
from hatschi_vorzimmer import MEHR
from stift import ORT, dunst, neu, rand

WURZEL = ORT.parents[1] / "hatschi" / "daten"
DATEN = json.loads((WURZEL / "bilder.json").read_text())
WERTE = json.loads((WURZEL / "werte.json").read_text())
ZIMMER = json.loads((WURZEL / "zimmer.json").read_text())
TITEL = {
    "H": ["#..#", "#..#", "#..#", "####", "#..#", "#..#", "#..#"],
    "A": [".##.", "#..#", "#..#", "####", "#..#", "#..#", "#..#"],
    "T": ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
    "S": [".###", "#...", "#...", ".##.", "...#", "...#", "###."],
    "C": [".###", "#...", "#...", "#...", "#...", "#...", ".###"],
    "I": ["#", "#", "#", "#", "#", "#", "#"],
    "!": ["#", "#", "#", "#", "#", ".", "#"],
}


def buchstabe(z):
    """Aus Blasen gesetzt: je Punkt ein runder Tupfen, darüber Licht und ein Hauch Schiller."""
    schritt, r = 4.4, 3.5
    muster = TITEL[z]
    b, h = round((len(muster[0]) - 1) * schritt + 2 * r) + 2, round(6 * schritt + 2 * r) + 2
    menge = set()
    for zy, zeile in enumerate(muster):
        for zx, c in enumerate(zeile):
            if c == "#":
                mx, my = 1 + r + zx * schritt, 1 + r + zy * schritt
                menge |= {(x, y) for x in range(b) for y in range(h) if (x + 0.5 - mx) ** 2 + (y + 0.5 - my) ** 2 <= r * r}
    im = neu(b, h + 2)
    for x, y in menge:
        im.putpixel((x, min(h + 1, y + 2)), (34, 66, 108, 255))
    for x, y in menge:
        t = y / h
        farbe = (34, 66, 108) if rand(menge, x, y) else tuple(round(a + (c - a) * t) for a, c in zip((255, 255, 255), (112, 190, 236)))
        if farbe != (34, 66, 108) and (x + 1, y + 1) not in menge or (x, y + 2) not in menge and not rand(menge, x, y):
            farbe = (72, 140, 204)
        im.putpixel((x, y), tuple(farbe) + (255,))
    return im


def titel():
    teile = [buchstabe(z) for z in "HATSCHI!"]
    im = neu(sum(t.width + 2 for t in teile) + 8, 46)
    x = 4
    for i, t in enumerate(teile):
        im.alpha_composite(t, (x, 5 + (0, 2, -1, 1, -2, 1, 0, -2)[i]))
        x += t.width + 2
    for x, y, r in ((9, 38, 4), (17, 40, 3), (im.width - 12, 38, 4), (92, 40, 3), (100, 41, 2)):
        im.alpha_composite(schaumball(r), (x - r, y - r))
    return im


def badegast(wer, niest):
    """Die große Figur mit Duschhaube fürs Menü."""
    im = neu(48, 40)
    tier = draw(wer, "schnuppern" if niest else "stehen")
    im.alpha_composite(tier, (2, 40 - tier.height))
    d = ImageDraw.Draw(im)
    x, y = (28, 24) if niest else (25, 21)
    d.ellipse((x - 9, y - 6, x + 7, y + 6), fill=HAUBE[1], outline=HAUBE[0])
    for a, c in ((-5, -2), (0, -3), (3, 0), (-2, 1), (-6, 2)):
        d.rectangle((x + a, y + c, x + a + 1, y + c + 1), fill=HAUBE[2])
    for a in range(-8, 8, 3):
        d.rectangle((x + a, y + 5, x + a + 1, y + 6), fill=HAUBE[2])
        d.point((x + a + 2, y + 6), fill=HAUBE[0])
    return im


def reihe(bilder):
    b, h = bilder[0].size
    im = Image.new("RGBA", (b * len(bilder), h))
    for i, bild in enumerate(bilder):
        im.alpha_composite(bild, (i * b, 0))
    return im


def bilder():
    f, g, r = DATEN["figur"], DATEN["gegner"], DATEN["roboter"]
    fertig = {wer: reihe([figur(wer, p, f["breite"], f["hoehe"]) for p in f["posen"]]) for wer in ("muffin", "brownie")}
    for art in ("lurch", "hupflurch"):
        fertig[art] = reihe([lurch(art, p, g["breite"], g["hoehe"]) for p in g["posen"]])
    for art, male in NEUE.items():
        fertig[art] = reihe([male(p, g["breite"], g["hoehe"]) for p in g["posen"]])
    k = DATEN["koenig"]
    fertig["sockenkoenig"] = reihe([koenig(p, k["breite"], k["hoehe"]) for p in k["posen"]])
    fertig["inhalt"] = reihe([inhalt(w, DATEN["inhalt"]["seite"]) for w in DATEN["inhalt"]["folge"]])
    fertig["fundstuecke"] = reihe([fundstueck(w, DATEN["fundstuecke"]["seite"]) for w in DATEN["fundstuecke"]["folge"]])
    fertig["tueren"] = reihe([tuer(z, ZIMMER["tuer"]["breite"], ZIMMER["tuer"]["hoehe"]) for z in DATEN["tueren"]])
    fertig["karte"] = karte(ZIMMER["zimmer"])
    fertig["roboter"] = reihe([roboter(i, r["breite"], r["hoehe"]) for i in (0, 1)])
    radien = {"klein": WERTE["blase"]["klein"]["radius"], "gross": WERTE["blase"]["gross"]["radius"], "huelle": WERTE["zuZweit"]["huelleRadius"], "riesig": WERTE["blase"]["gross"]["radius"] + WERTE["fundstuecke"]["shampoo"]["radiusMehr"]}
    for name, radius in radien.items():
        fertig[f"blase-{name}"] = reihe([blase(radius, i % 4, i > 3) for i in range(8)])
        fertig[f"platzt-{name}"] = reihe([platzer(radius, i) for i in range(3)])
    fertig["schaum"] = schaumball(DATEN["schaum"] // 2)
    fertig["kacheln"] = kacheln()
    for name in BAEDER:
        fertig[f"bad-{name}"] = kulisse(name)
    for name, male in MEHR.items():
        fertig[f"bad-{name}"] = dunst(male(), (232, 232, 232), 0.3)
    for name, male in {**SOFA, **KELLER}.items():
        fertig[f"bad-{name}"] = dunst(male(), (196, 190, 208), 0.22)
    fertig["abspann"] = abspann()
    o, fe = DATEN["oberlurch"], DATEN["feder"]
    for stufe in range(3):
        fertig[f"oberlurch-{stufe}"] = reihe([oberlurch(p, stufe, o["breite"], o["hoehe"], WERTE["oberlurch"]["groessen"]) for p in o["posen"]])
    fertig["trommel"] = reihe([trommel(i, DATEN["trommel"]) for i in range(4)])
    fertig["feder"] = reihe([feder(p, fe["breite"], fe["hoehe"]) for p in fe["posen"]])
    fertig["menue"] = menue()
    fertig["titel"] = titel()
    fertig["badegaeste"] = reihe([badegast(w, n) for w in ("muffin", "brownie") for n in (False, True)])
    return fertig


def baue(ziel):
    for name, im in bilder().items():
        im.save(ziel / f"hatschi-{name}.png")
