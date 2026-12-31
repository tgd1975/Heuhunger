"""Muffin mit Zauberhut und Brownie mit Nussschalenhelm, alle Posen 44 x 44, Blick nach rechts.

Die Körper kommen aus figuren.draw, dazu eigene Stützpunkte, Gesicht und Ausrüstung.
"""
from PIL import ImageDraw
from figuren import C, POSE, draw
from pfeifkonzert_mittel import klangstab, neu

FELD = 44


def _anders(name, **neues):
    return {**POSE[name], **neues}


def _versetzt(name, dx=0, dy=0):
    """Dieselbe Haltung, der Körper (ohne Füße) verschoben."""
    p = POSE[name]
    schieb = lambda q: (q[0] + dx, q[1] + dy)
    return {**p, "sp": [(x + dx, y + dy, r) for x, y, r in p["sp"]], "ear": schieb(p["ear"]), "eye": schieb(p["eye"]), "nose": schieb(p["nose"]),
            "paws": [schieb(q) for q in p.get("paws", [])]}


MAENNCHEN = POSE["maennchen"]
# Kopf ein Stück höher und zurück: schaut hinauf
STAUNEN_4 = _anders("stehen", sp=[(8, 13, 7.2), (15, 11, 8.8), (21, 10.4, 8.2), (26.5, 9, 6.8), (30.5, 7.6, 3.8)], sz=(38, 24),
                    ear=(22, 4), eye=(27, 6), nose=(33, 6), feet=[(8, 22), (12, 22), (23, 20), (27, 20)])
SITZEN = dict(sz=(34, 25), sp=[(10, 15.5, 7.6), (14, 13.5, 8.4), (19, 12.6, 7.6), (23.5, 11.4, 6.6), (28, 11, 3.4)], ear=(20, 6), eye=(24, 10), nose=(30, 11),
              feet=[(7, 23), (12, 23), (21, 23), (24, 23)], fl=True)
SCHLAFEN = dict(sz=(34, 22), sp=[(10, 12, 7.8), (15, 10.6, 9.6), (20, 11.4, 9), (24.5, 14, 6.6), (28, 16.4, 3.4)], ear=(22, 7), eye=(25, 13), nose=(30, 16),
                feet=[(9, 20), (13, 20), (21, 20), (24, 20)], fl=True)
# Ganz flach an den Boden gedrückt, Ohren angelegt
DUCKEN = dict(sz=(40, 13), sp=[(7, 7.6, 4.6), (15, 6.4, 6), (23, 6.6, 5.8), (30, 8, 4.8), (36, 9.6, 2.8)], ear=(26, 5), eye=(32, 7), nose=(38, 9),
              feet=[(6, 11), (11, 11), (24, 11), (29, 11)], fl=True, klein=True)
KRIECHEN_3 = _anders("kriechen", sp=[(7.5, 6.3, 4.5), (16, 5.6, 5.4), (24, 5.6, 5.2), (32, 6.2, 4.7), (37.5, 7.4, 2.8)], sz=(42, 12), klein=True,
                     feet=[(8, 10), (13, 10), (23, 10), (28, 10)])
# Männchen, Kopf in den Nacken: pfeift aus voller Brust
PFEIFEN_HOCH = _anders("maennchen", sp=[(9, 26, 7.4), (10, 20, 7.8), (11.5, 13.5, 6.7), (14, 7.6, 5.8), (19, 5.6, 3.2)], ear=(8, 5), eye=(15, 5), nose=(21, 4),
                       paws=[(18, 17), (19, 13)])
MAENNCHEN_VOR = _versetzt("maennchen", 1, 1)

# Name der Pose: (Haltung bei Muffin, Haltung bei Brownie, Gesicht)
HALTUNG = {
    "stehen": ("stehen", "maennchen", None),
    "gehen1": ("kriechen", "laufen", None),
    "gehen2": (KRIECHEN_3, "stehen", None),
    "gehen3": ("kriechen2", "laufen2", None),
    "pfeifen1": (MAENNCHEN, MAENNCHEN, "pfeifen1"),
    "pfeifen2": (PFEIFEN_HOCH, PFEIFEN_HOCH, "pfeifen2"),
    "stumm": (MAENNCHEN_VOR, MAENNCHEN_VOR, "stumm"),
    "staunen": (STAUNEN_4, PFEIFEN_HOCH, "staunen"),
    "ducken": (DUCKEN, DUCKEN, "ducken"),
    "hupfen": ("popcornen", "popcornen", "hupfen"),
    "sitzen": (SITZEN, SITZEN, None),
    "schlafen": (SCHLAFEN, SCHLAFEN, "schlafen"),
    "fressen": ("fressen", "fressen", "fressen"),
    "lachen": (MAENNCHEN, PFEIFEN_HOCH, "lachen"),
    "finster": ("stehen", MAENNCHEN_VOR, "finster"),
    "stupsen": ("schnuppern", "schnuppern", None),
    "tragen": ("stehen", "stehen", "tragen"),
    "ohne-stehen": ("stehen", "maennchen", None),
    "ohne-gehen1": ("kriechen", "laufen", None),
    "ohne-gehen2": (KRIECHEN_3, "stehen", None),
    "ohne-gehen3": ("kriechen2", "laufen2", None),
    "ohne-pfeifen1": (MAENNCHEN, MAENNCHEN, "pfeifen1"),
    "ohne-pfeifen2": (PFEIFEN_HOCH, PFEIFEN_HOCH, "pfeifen2"),
    "ohne-stumm": (MAENNCHEN_VOR, MAENNCHEN_VOR, "stumm"),
    "ohne-staunen": (STAUNEN_4, PFEIFEN_HOCH, "staunen"),
    "ohne-ducken": (DUCKEN, DUCKEN, "ducken"),
    "ohne-hupfen": ("popcornen", "popcornen", "hupfen"),
    "ohne-sitzen": (SITZEN, SITZEN, None),
    "ohne-schlafen": (SCHLAFEN, SCHLAFEN, "schlafen"),
    "ohne-fressen": ("fressen", "fressen", "fressen"),
    "ohne-lachen": (MAENNCHEN, PFEIFEN_HOCH, "lachen"),
    "ohne-finster": ("stehen", MAENNCHEN_VOR, "finster"),
    "ohne-stupsen": ("schnuppern", "schnuppern", None),
    "ohne-tragen": ("stehen", "stehen", "tragen"),
}


def magierhut():
    """Aus einem Bogen Geschenkpapier gedreht."""
    im = neu(17, 16)
    d = ImageDraw.Draw(im)
    d.polygon([(2, 13), (13, 13), (10, 5), (12, 0), (6, 4)], fill=(70, 84, 176), outline=(36, 40, 98))
    d.line((5, 10, 7, 5), fill=(126, 146, 226))
    d.ellipse((0, 11, 16, 15), fill=(70, 84, 176), outline=(36, 40, 98))
    d.line((3, 12, 11, 12), fill=(126, 146, 226))
    d.point([(8, 8), (7, 9), (8, 9), (9, 9), (8, 10)], fill=(255, 220, 100))
    d.point([(10, 3), (5, 13), (12, 13)], fill=(255, 236, 160))
    return im


def nusshelm():
    """Eine halbe Walnuss."""
    im = neu(15, 10)
    d = ImageDraw.Draw(im)
    d.pieslice((0, 0, 14, 17), 180, 360, fill=(176, 122, 72), outline=(92, 56, 36))
    d.line((0, 8, 14, 8), fill=(92, 56, 36))
    d.line((7, 0, 7, 7), fill=(122, 80, 48))
    for a in (((3, 3), (3, 6)), ((10, 2), (11, 6)), ((5, 5), (5, 7)), ((9, 5), (9, 6))):
        d.line(a, fill=(136, 90, 54))
    d.point([(3, 2), (4, 1), (5, 1), (4, 2)], fill=(226, 178, 120))
    return im


def _gesicht(tier, wer, pose, art):
    """Malt den Ausdruck in das fertige Tier. Gibt Zutaten zurück, die außerhalb liegen dürfen."""
    d = ImageDraw.Draw(tier)
    p = POSE[pose] if isinstance(pose, str) else pose
    x, y = p["eye"]
    nx, ny = p["nose"]
    lid = (164, 150, 166) if wer == "muffin" else (84, 58, 44)
    fell = C["blk"] if wer == "muffin" else C["bei2"]

    def zu():
        d.rectangle((x - 1, y - 1, x + 2, y + 2), fill=fell)

    def mund(gross):
        d.ellipse((nx - 3, ny + 1, nx - 3 + gross, ny + 1 + gross), fill=(120, 56, 66), outline=(70, 32, 44))
        if gross >= 3:
            d.point((nx - 1, ny + 3), fill=(226, 120, 120))

    if art in ("pfeifen1", "pfeifen2"):
        mund(2 if art == "pfeifen1" else 3)
    elif art == "stumm":
        mund(4)
        d.line((x - 1, y - 3, x + 2, y - 2), fill=lid)  # ratlose Braue
    elif art == "staunen":  # weit offene Augen, hochgezogene Braue
        d.rectangle((x - 1, y - 1, x + 2, y + 2), fill=C["eye"])
        d.point([(x - 1, y - 1), (x + 2, y - 1), (x - 1, y + 2), (x + 2, y + 2)], fill=fell)
        d.point([(x + 1, y - 1), (x, y + 1)], fill=C["shine"])
        d.line([(x - 2, y - 3), (x, y - 4), (x + 3, y - 3)], fill=lid)
        mund(2)
    elif art == "ducken":
        zu()
        d.rectangle((x, y, x + 1, y + 1), fill=C["eye"])
        d.line((x - 1, y - 1, x + 2, y), fill=lid)
    elif art == "hupfen":
        mund(3)
    elif art == "schlafen":
        zu()
        d.line([(x - 1, y), (x, y + 1), (x + 1, y + 1), (x + 2, y)], fill=lid)
    elif art == "fressen":
        d.line((nx - 2, ny + 2, nx + 3, ny + 3), fill=(116, 170, 70))  # ein Halm im Maul
        d.point((nx + 4, ny + 2), fill=(196, 232, 130))
    elif art == "lachen":
        zu()
        d.line([(x - 1, y + 1), (x, y), (x + 1, y), (x + 2, y + 1)], fill=lid)
        mund(3)
    elif art == "finster":
        d.line((x - 2, y - 3, x + 3, y), fill=lid, width=2)
        d.line((nx - 3, ny + 3, nx - 1, ny + 2), fill=(96, 56, 62))


def hutplatz(wer, name):
    """Wo Hut oder Helm im Feld sitzt (links oben): über das Ohr gesetzt, aber nie über die Augen."""
    haltung = HALTUNG[name][0 if wer == "muffin" else 1]
    art = HALTUNG[name][2]
    p = POSE[haltung] if isinstance(haltung, str) else haltung
    breit, hoch = (magierhut() if wer == "muffin" else nusshelm()).size
    ox, oy = (FELD - p["sz"][0]) // 2, FELD - p["sz"][1]
    ex, ey = p["ear"]
    x = ex + 3 + ox - breit // 2
    unten = min(ey + 2, p["eye"][1] - (1 if art in ("staunen", "stumm", "finster") else 0)) + oy
    return min(FELD - breit, max(0, x)), max(0, unten - hoch)


def figur(wer, name):
    """Ein Feld 44 x 44, Füße unten mittig."""
    haltung = HALTUNG[name][0 if wer == "muffin" else 1]
    art = HALTUNG[name][2]
    p = POSE[haltung] if isinstance(haltung, str) else haltung
    tier = draw(wer, haltung)
    _gesicht(tier, wer, haltung, art)
    im = neu(FELD, FELD)
    ox, oy = (FELD - tier.width) // 2, FELD - tier.height
    im.alpha_composite(tier, (max(0, ox), oy))
    d = ImageDraw.Draw(im)
    nx, ny = p["nose"][0] + ox, p["nose"][1] + oy
    if art in ("pfeifen1", "pfeifen2"):  # zwei Bögen Ton vor dem Maul
        for r in (4, 7):
            if r == 4 or art == "pfeifen2":
                d.arc((nx - r + 1, ny + 2 - r, nx + r + 1, ny + 2 + r), -40, 40, fill=(255, 236, 160))
    elif art == "stumm":  # ein Tropfen Verlegenheit, kein Ton
        tx, ty = p["ear"][0] + ox - 6, max(3, p["ear"][1] + oy - 2)
        d.polygon([(tx, ty - 3), (tx + 2, ty), (tx, ty + 2), (tx - 2, ty)], fill=(170, 214, 248), outline=(74, 120, 176))
    elif art == "tragen":
        stab = klangstab("", 13, True, 5).rotate(90, expand=True)
        im.alpha_composite(stab, (min(FELD - stab.width, nx - 7), ny + 1))
    elif art == "hupfen":
        for a, b in ((8, 42), (13, 43), (34, 43), (38, 41)):
            d.line((a, b, a + 2, b), fill=(236, 226, 214))
    if not name.startswith("ohne-"):
        ganz = neu(FELD, FELD)
        ganz.paste(magierhut() if wer == "muffin" else nusshelm(), hutplatz(wer, name))
        im.alpha_composite(ganz)
    return im
