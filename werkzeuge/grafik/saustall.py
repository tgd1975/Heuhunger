"""Saustall: legt alle Bilder zusammen. Größen und Reihenfolgen kommen aus saustall/daten/."""
import json
from PIL import ImageDraw
from figuren import draw
from saustall_dinge import DINGE, ding, korb, kram, oma, polster, sauger, sitzt, stern, werfer, zuckerlpapier
from saustall_zimmer import MOEBEL, menue, zimmer
from stift import FARBEN as F, ORT, dunkler, neu, umrande

WURZEL = ORT.parents[1] / "saustall" / "daten"
DATEN = json.loads((WURZEL / "bilder.json").read_text())
PLAN = json.loads((WURZEL / "moebel.json").read_text())
TITEL = {
    "S": [".####", "##...", "##...", ".###.", "...##", "...##", "####."],
    "A": [".###.", "##.##", "##.##", "#####", "##.##", "##.##", "##.##"],
    "U": ["##.##", "##.##", "##.##", "##.##", "##.##", "##.##", ".###."],
    "T": ["######", "..##..", "..##..", "..##..", "..##..", "..##..", "..##.."],
    "L": ["##...", "##...", "##...", "##...", "##...", "##...", "#####"],
    "!": ["##", "##", "##", "##", "##", "..", "##"],
}
STOFFE = [((214, 92, 84), (250, 170, 150)), ((84, 132, 196), (160, 200, 236)), ((236, 184, 72), (252, 226, 150)), ((112, 164, 96), (178, 212, 150)), ((160, 112, 180), (208, 172, 222))]


def reihe(bilder):
    b, h = bilder[0].size
    im = neu(b * len(bilder), h)
    for i, bild in enumerate(bilder):
        im.alpha_composite(bild, (i * b, 0))
    return im


def flicken(z, stoff, schief):
    """Ein Buchstabe wie aus Gewand ausgeschnitten, mit Naht und Schatten."""
    grund, licht = stoff
    muster, g = TITEL[z], 4
    b, h = len(muster[0]) * g + 4, 7 * g + 4
    maske = {(2 + x * g + a, 1 + y * g + c) for y, zeile in enumerate(muster) for x, p in enumerate(zeile) if p == "#" for a in range(g) for c in range(g)}
    im = neu(b + 2, h + 2)
    for x, y in maske:
        im.putpixel((x + 1, y + 2), dunkler(grund, 0.36))
    for x, y in maske:
        randig = any((x + a, y + c) not in maske for a, c in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        streif = (x + y * schief) % 9 < 2
        im.putpixel((x, y), dunkler(grund, 0.5) if randig else licht + (255,) if streif or (x - 1, y - 2) not in maske else grund + (255,))
    return im


def titel():
    teile = [flicken(z, STOFFE[i % 5], (1, 0, 2)[i % 3]) for i, z in enumerate("SAUSTALL!")]
    im = neu(sum(t.width - 1 for t in teile) + 6, 40)
    x = 3
    for i, t in enumerate(teile):
        im.alpha_composite(t, (x, 4 + (0, 3, -2, 1, -1, 3, 0, -2, 1)[i]))
        x += t.width - 1
    socke = DINGE["socke"]
    im.alpha_composite(socke, (30, 0))
    return im


def bilder():
    fertig = {}
    for name, male in (("ding", ding), ("korb", korb), ("werfer", werfer)):
        m = DATEN[name]
        fertig["dinge" if name == "ding" else name] = reihe([male(w, m["breite"], m["hoehe"]) for w in m["folge"]])
    s = DATEN["staub"]
    fertig["staub"] = reihe([stern(s["breite"], s["hoehe"], i) for i in s["folge"]])
    m = DATEN["werfer"]
    fertig["werfer2"] = reihe([werfer(w, m["breite"], m["hoehe"], 1) for w in m["folge"]])
    m = DATEN["sitzt"]
    fertig["sitzt"] = reihe([sitzt(i, m["breite"], m["hoehe"]) for i in m["folge"]])
    m = DATEN["sauger"]
    fertig["sauger"] = reihe([sauger(i, m["breite"], m["hoehe"]) for i in m["folge"]])
    m = DATEN["polster"]
    fertig["polster"] = polster(m["breite"], m["hoehe"])
    for plan in ("allein", "halb"):
        for art, (male, h) in MOEBEL.items():
            assert h == DATEN["moebelhoehe"][art], art
            fertig[f"{art}-{plan}"] = reihe([male(PLAN[plan][art]["b"], h, offen) for offen in (False, True)])
    bett = PLAN["allein"]["bett"]
    halb = PLAN["halb"]["bett"]
    for nacht, zusatz in ((False, ""), (True, "-nacht")):
        fertig[f"zimmer-allein{zusatz}"] = zimmer((bett["x"], bett["b"]), False, nacht)
        fertig[f"zimmer-halb{zusatz}"] = zimmer((halb["x"], 320 - 2 * halb["x"]), True, nacht)
    fertig["zimmer-abspann"] = zimmer((bett["x"], bett["b"]), False, leer=True)
    m = DATEN["oma"]
    fertig["oma"] = reihe([oma(p, m["breite"], m["hoehe"]) for p in m["folge"]])
    fertig["papier"] = zuckerlpapier(DATEN["papier"]["breite"], DATEN["papier"]["hoehe"])
    fertig["kram"] = kram(DATEN["kram"]["breite"], DATEN["kram"]["hoehe"])
    fertig["menue"] = menue()
    fertig["titel"] = titel()
    return fertig


def traeger(wer, pose, korbinhalt, flip=False):
    """Figur mit Korb am Rücken, für die Kachel auf der Hauptseite."""
    k = DATEN["korb"]
    tier = draw(wer, pose)
    im = neu(48, 76)
    x, y = 24, 76
    im.alpha_composite(tier, (x - tier.width // 2, y - tier.height))
    oben = y - (30 if pose == "maennchen" else 18)
    im.alpha_composite(korb("hinten", k["breite"], k["hoehe"]), (x - 12, oben - k["hoehe"]))
    for i, was in enumerate(korbinhalt):
        d = DINGE[was]
        im.alpha_composite(d, (x - d.width // 2, oben - 4 - i * 8 - d.height))
    im.alpha_composite(korb("vorne", k["breite"], k["hoehe"]), (x - 12, oben - k["hoehe"]))
    return im.transpose(0) if flip else im


def baue(ziel):
    for name, im in bilder().items():
        im.save(ziel / f"saustall-{name}.png")
