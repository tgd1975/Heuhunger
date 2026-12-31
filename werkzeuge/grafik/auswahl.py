"""Auswahlseite: je Spiel eine kleine Szene für die Kachel, zwei Bilder nebeneinander. Das zweite sieht man beim Zeigen.

Die Szenen sind aus den Bildern der Spiele gesetzt. Größe und Name stehen auch in start/seite.css und start/spiele.json.
"""
import json
from PIL import Image, ImageDraw
import hatschi
import kuckuck
import pfeifkonzert_keller
import pfoten
import saustall
import stibitzt
from figuren import draw, h as rausch
from hatschi_bad import menue as badezimmer
from hatschi_blasen import blase, schaumball
from hatschi_figuren import lurch
from futter import futter
from hintergruende import garten
from kacheln import kacheln
from pfeifkonzert_figuren import figur, hutplatz, magierhut
from saustall_dinge import DINGE
from saustall_zimmer import MOEBEL, zimmer
from stift import FARBEN as F, neu, heuhaufen

B, H = 96, 64


def setze(im, bild, mitte, unten):
    """Stellt ein Bild mit der Mitte und der Unterkante an diese Stelle, Überstehendes fällt weg."""
    ganz = neu(B, H)
    ganz.paste(bild, (mitte - bild.width // 2, unten - bild.height))
    im.alpha_composite(ganz)


def schatten(im, mitte, y, breite):
    fleck = neu(B, H)
    ImageDraw.Draw(fleck).ellipse((mitte - breite // 2, y - 2, mitte + breite // 2, y + 1), fill=(30, 40, 30, 70))
    im.alpha_composite(fleck)


def heuhunger(phase):
    """Muffin kriecht unter dem Brett durch, Brownie springt vom Brett zum Heu."""
    im = garten().crop((36, 62, 36 + B, 62 + H)).convert("RGBA")
    teile = dict(zip(("boden_oben", "boden_fuellung", "block", "block_oben", "halb", "brett_links", "brett_mitte", "brett_rechts"), kacheln("garten")))
    for x in range(0, B, 16):
        im.alpha_composite(teile["boden_oben"], (x, 52))
    im.alpha_composite(teile["brett_mitte"], (0, 32))
    im.alpha_composite(teile["brett_mitte"], (16, 32))
    im.alpha_composite(teile["brett_rechts"], (32, 32))
    setze(im, heuhaufen(40, 27, pfoten.HEU, 5), 77, 55)
    schatten(im, 25 + 2 * phase, 53, 34)
    setze(im, draw("muffin", "kriechen2" if phase else "kriechen"), 25 + 2 * phase, 54)
    setze(im, draw("brownie", "springen"), 38 + 8 * phase, 31 - 2 * phase)
    return im


def kuckuck_im_heu(phase):
    """Zwei Löcher im Heu, zwei Köpfe, davor die Tasten dazu."""
    luft = 12  # die Halme rund um die Löcher brauchen Platz über den Rand hinaus
    heu = kuckuck.huegel("links").crop((100, 56, 100 + B + 2 * luft, 56 + H + luft))
    im, vorne = heu.copy(), neu(*heu.size)
    orte = ((luft + 25, 28), (luft + 71, 28))
    wahl = (("brownie", "froh", 0), ("muffin", "blinzeln", 9)) if phase else (("brownie", "schauen", 2), ("muffin", "schauen", 5))
    for i, ((x, y), (wer, pose, tiefer)) in enumerate(zip(orte, wahl)):
        kuckuck.hoehle(im, x, y)
        kuckuck.kranz(im, x, y, 40 + i, 150, 390, 70)
        kuckuck.lippe(vorne, heu, x, y, 60 + i)
        tier = kuckuck.kopf(wer, pose)
        im.alpha_composite(tier, (x - tier.width // 2, max(0, y + 13 + tiefer - tier.height)))
    im.alpha_composite(vorne)
    for i, ((x, _), z) in enumerate(zip(orte, "QE")):
        tief = phase and not i
        im.alpha_composite(kuckuck.tasten((19, 17))[2 if tief else 0], (x - 9, 45))
        pfoten.schreibe(im, x - 2, 47 + tief * 2, z, (74, 46, 28))
    return im.crop((luft, 0, luft + B, H))


def zehn_pfoten(phase):
    """Brownie tippt, Muffin schaut zu, und auf dem Papier steht, worum es geht."""
    im = pfoten.tisch().crop((60, 52, 60 + B, 52 + H)).convert("RGBA")
    d = ImageDraw.Draw(im)
    d.rectangle((36, 3, 65, 30), fill=(255, 250, 232), outline=(196, 178, 140))
    pfoten.schreibe(im, 41, 6, "HEU", (74, 46, 28))
    for y, lang in ((18, 19), (22, 21), (26, 12 + 6 * phase)):
        d.line((41, y, 41 + lang, y), fill=(178, 160, 136))
    d.rectangle((0, 43, B, H), fill=(70, 60, 76))
    d.line((0, 42, B, 42), fill=(142, 132, 148))
    d.line((0, 43, B, 43), fill=(96, 86, 104))
    for i, z in enumerate("DHEUFK"):
        an = z in "HEU"
        unten = an and i == 1 + 2 * phase
        x = -1 + i * 17
        pfoten.kappe(d, x, 45 + unten, 16, 16 - unten, pfoten.KAPPEN["hinweis" if unten else "gut" if an else "frei"])
        pfoten.schreibe(im, x + 5, 48 + unten, z, (74, 64, 74))
    for i in range(6):
        pfoten.kappe(d, -9 + i * 17, 62, 16, 16, pfoten.KAPPEN["frei"])
    setze(im, draw("brownie", "maennchen"), 21 + phase, 47 + phase)
    setze(im, draw("muffin", "schnuppern" if phase else "stehen").transpose(Image.Transpose.FLIP_LEFT_RIGHT), 77 - 3 * phase, 47)
    return im


def hatschi_szene(phase):
    """Muffin niest, der Lurch sitzt in der Blase."""
    im = badezimmer().crop((30, 104, 30 + B, 104 + H)).convert("RGBA")
    d = ImageDraw.Draw(im)
    schatten(im, 25, 61, 36)
    setze(im, hatschi.badegast("muffin", bool(phase)), 26, 61)
    x, y, r = 72, 23 - 3 * phase, 15
    setze(im, lurch("lurch", "gefangen2" if phase else "gefangen", 20, 20), x, y + 11)
    kugel = blase(r, phase)
    im.alpha_composite(kugel, (x - kugel.width // 2, y - kugel.height // 2))
    for bx, by, br in ((52, 41, 5), (45, 28, 3), (58, 9, 4)) if phase else ((49, 33, 4), (56, 8, 3)):
        kugel = blase(br, 1)
        im.alpha_composite(kugel, (bx - kugel.width // 2, by - kugel.height // 2))
    for bx, br in ((66, 4), (74, 5), (83, 4), (90, 3)):
        im.alpha_composite(schaumball(br), (bx - br, 60 - 2 * br))
    return im


def saustall_szene(phase):
    """Brownie fängt, was von oben kommt, der Kasten steht schon offen."""
    raum = zimmer((400, 20), False)
    im = neu(B, H)
    im.paste(raum.crop((8, 28, 8 + B, 28 + 16)), (0, 0))
    im.paste(raum.crop((8, 132, 8 + B, 132 + 48)), (0, 16))
    ImageDraw.Draw(im).rectangle((0, 16, B, 29), fill=raum.getpixel((40, 60)))
    kasten, h = MOEBEL["kasten"]
    schrank = kasten(32, h, bool(phase))
    im.alpha_composite(schrank.crop((0, 16, 32, h)), (3, 40 - h + 16 - 3))
    x = 66 - 10 * phase
    schatten(im, x, 61, 34)
    im.alpha_composite(saustall.traeger("brownie", "laufen" if phase else "stehen", ["stift", "haube", "leiberl"][: 2 + phase], bool(phase)).crop((0, 14, 48, 76)), (x - 24, 0))
    if not phase:
        im.alpha_composite(DINGE["leiberl"], (59, 10))
    im.alpha_composite(DINGE["ball"], (81, 16 + 34 * phase - (4 if phase else 0)))
    return im


def stibitzt_szene(phase):
    """Die Maus zieht einen Paprika zwischen den Gläsern durch, Brownie wartet an der Schüssel."""
    im = stibitzt.tisch_nacht(stibitzt.tisch_hell()).crop((112, 34, 112 + B, 34 + H))
    d = ImageDraw.Draw(im)
    for x, y, art in ((10, 10, "glas"), (25, 13, "milch"), (40, 9, "glas"), (8, 53, "kakao"), (23, 56, "glas")):
        setze(im, stibitzt.geschirr(art), x, y + 7)
    setze(im, draw("brownie", "popcornen" if phase else "maennchen").transpose(Image.Transpose.FLIP_LEFT_RIGHT), 76, 45 - 3 * phase)
    setze(im, stibitzt.schuessel(), 70, 64)
    x, y = 22 + 12 * phase, 31 + 2 * phase
    for i in range(12):  # das Kabel hinter der Maus
        d.rectangle((x + 10 - i * 3, y + 12 - (i + phase) % 4 // 2, x + 12 - i * 3, y + 13 - (i + phase) % 4 // 2), fill=(140, 138, 156))
    setze(im, futter()["paprika_0"], x + 1, y + 10)
    setze(im, stibitzt.maus(True), x + 7, y + 15)
    return im


def pfeifkonzert(phase):
    """Muffin mit Hut vor einer Lade. Beim Zeigen ist sie offen, es glänzt heraus, und der Hut hupft."""
    im = pfeifkonzert_keller.kulissen()["keller-hell"].crop((40, 80, 40 + B, 80 + H)).convert("RGBA")
    d = ImageDraw.Draw(im)
    holz, hell, tief, knopf = (164, 112, 78), (206, 156, 108), (92, 56, 42), (244, 196, 84)
    schatten(im, 70, 57, 52)
    d = ImageDraw.Draw(im)
    for x in (48, 87):  # Füße
        d.rectangle((x, 54, x + 4, 58), fill=tief)
    d.rectangle((46, 20, 93, 54), fill=holz, outline=tief)
    d.rectangle((44, 17, 95, 21), fill=hell, outline=tief)
    for y in (24, 39):  # zwei Laden
        d.rectangle((50, y, 89, y + 12), fill=(150, 100, 70), outline=tief)
        d.line((51, y + 1, 88, y + 1), fill=hell)
        d.rectangle((67, y + 5, 72, y + 7), fill=knopf, outline=(112, 70, 34))
    if phase:
        strahlen = neu(B, H)
        s = ImageDraw.Draw(strahlen)
        for x0, x1 in ((40, 52), (60, 68), (78, 86), (94, 100)):
            s.polygon([(62, 30), (76, 30), (x1, 0), (x0, 0)], fill=(255, 232, 150, 72))
        im.alpha_composite(strahlen)
        d = ImageDraw.Draw(im)
        d.rectangle((50, 24, 89, 36), fill=(52, 32, 34), outline=tief)  # das Loch
        d.polygon([(46, 33), (50, 26), (89, 26), (93, 33)], fill=(255, 214, 110), outline=tief)
        d.polygon([(52, 32), (55, 28), (84, 28), (87, 32)], fill=(255, 246, 200))
        d.rectangle((46, 33, 93, 46), fill=(164, 112, 78), outline=tief)  # herausgezogen
        d.line((47, 34, 92, 34), fill=hell)
        d.rectangle((67, 39, 72, 41), fill=knopf, outline=(112, 70, 34))
        for x, y in ((48, 20), (90, 14), (70, 8), (56, 12)):
            d.line((x - 2, y, x + 2, y), fill=(255, 246, 190))
            d.line((x, y - 2, x, y + 2), fill=(255, 246, 190))
    schatten(im, 23, 59, 34)
    name = "ohne-staunen" if phase else "ohne-stehen"
    setze(im, figur("muffin", name), 23, 61)
    x, y = hutplatz("muffin", name)
    ganz = neu(B, H)
    ganz.paste(magierhut(), (23 - 22 + x, 61 - 44 + y - (7 if phase else 0)))
    im.alpha_composite(ganz)
    if phase:  # der Hut hupft
        d = ImageDraw.Draw(im)
        for dx in (3, 13):
            d.line((23 - 22 + x + dx, 61 - 44 + y + 8, 23 - 22 + x + dx, 61 - 44 + y + 10), fill=(236, 226, 214))
    return im


SZENEN = {"heuhunger": heuhunger, "kuckuck-im-heu": kuckuck_im_heu, "zehn-pfoten": zehn_pfoten, "hatschi": hatschi_szene, "stibitzt": stibitzt_szene, "saustall": saustall_szene, "pfeifkonzert": pfeifkonzert}


def baue(ziel):
    for name, male in SZENEN.items():
        im = neu(2 * B, H)
        for phase in (0, 1):
            im.paste(male(phase), (phase * B, 0))
        im.convert("RGB").save(ziel / f"auswahl-{name}.png")
