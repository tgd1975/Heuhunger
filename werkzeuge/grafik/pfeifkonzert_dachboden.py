"""Der Dachboden, 480 x 150: Koffer, Schirme, Zelt, das Sockennest und der Bilch."""
import random
from PIL import ImageDraw
from figuren import h as rausch
from pfeifkonzert_figuren import magierhut
from pfeifkonzert_leute import bilch_zustaende, laterne, patschen
from pfeifkonzert_mittel import (GOLD, KALT, WARM, beleuchte, dunkler, flocken, liegender_stab, misch, neu, schreibe, verlauf,
                                 zustaende)
from pfeifkonzert_sterne import ANZAHL, LUKE_FOLGE, sternbild

NAME = "dachboden"
B, H = 480, 150
LICHT = dict(umgebung=(0.5, 0.46, 0.66), lampen=[(262, 128, 90, WARM, 0.75), (225, 20, 74, KALT, 0.5)])
# Nacht, aber auf dem Handy muss man Koffer und Schirme noch sehen
FINSTER = dict(umgebung=(0.36, 0.35, 0.58), lampen=[(225, 20, 60, KALT, 0.3)])
MAI = dict(umgebung=(1.0, 0.98, 0.94), lampen=[])
LICHT_JE = {**{f"bilch-{z}": MAI for z in ("froh", "reicht", "bloss", "turnt1", "turnt2")}, "patschen": MAI}
OHNE_LICHT = {"licht", "flocken-boden", "sterne", "sterne-luke", "zzz"}

BRETT, BALKEN, BALKEN_HELL, BALKEN_TIEF = (104, 80, 76), (138, 98, 74), (182, 134, 96), (76, 52, 50)
SOCKEN = ((214, 92, 84), (92, 134, 190), (236, 190, 96), (124, 168, 116), (180, 132, 186), (232, 224, 210), (226, 142, 96))
RAHMEN = (230, 224, 214)


def _raum():
    im = neu(B, H, BRETT)
    d = ImageDraw.Draw(im)
    for y in range(0, 122, 9):  # Dachschalung
        d.line((0, y, B, y), fill=(84, 62, 62))
        for x in range(-20, B, 70):
            v = x + int(rausch(x, y, 4) * 40)
            d.line((v, y, v, y + 9), fill=(84, 62, 62))
    for x0, x1, s in ((-10, 112, 1), (B + 10, B - 112, -1)):  # Giebel: schräge Balken
        d.polygon([(x0, 122), (x0 + 14 * s, 122), (x1 + 12 * s, -2), (x1, -2)], fill=BALKEN, outline=BALKEN_TIEF)
        d.line((x0 + 3 * s, 120, x1 + 3 * s, 0), fill=BALKEN_HELL)
    d.rectangle((0, 50, B, 57), fill=BALKEN, outline=BALKEN_TIEF)
    d.line((0, 51, B, 51), fill=BALKEN_HELL)
    d.rectangle((0, 120, B, H), fill=(136, 100, 80))
    d.line((0, 120, B, 120), fill=(76, 52, 50))
    for i, y in enumerate((127, 135, 144)):
        d.line((0, y, B, y), fill=(106, 76, 64))
        for x in range(0, B, 80):
            d.line((x + i * 27, y - 7, x + i * 27, y), fill=(106, 76, 64))
    for a in range(4):  # Spinnweben im Eck
        d.line((0, 57 + a * 6, 8 + a * 7, 57), fill=(150, 136, 140))
    return im


def kulissen():
    return {"dachboden-hell": beleuchte(_raum(), **LICHT), "dachboden-finster": beleuchte(_raum(), **FINSTER)}


def _tuer(im, d, name):
    """34 x 68, unten mittig auf 18/132."""
    d.rectangle((0, 0, 33, 67), fill=(84, 58, 56), outline=BALKEN_TIEF)
    if name == "zu":
        d.rectangle((3, 3, 30, 67), fill=(132, 92, 70), outline=(76, 48, 40))
        for x in (12, 21):
            d.line((x, 4, x, 66), fill=(98, 66, 52))
        d.line((3, 16, 30, 16), fill=(98, 66, 52), width=2)
        d.line((3, 52, 30, 52), fill=(98, 66, 52), width=2)
        d.ellipse((24, 34, 28, 38), fill=GOLD[2], outline=GOLD[0])
    else:
        d.rectangle((3, 3, 30, 67), fill=(40, 30, 46))
        for i, y in enumerate((50, 58, 66)):  # Stufen hinunter
            d.line((6 + i, y, 30, y), fill=(120, 86, 70))
        d.polygon([(30, 3), (24, 7), (24, 67), (30, 67)], fill=(132, 92, 70), outline=(76, 48, 40))


def _luke(im, d, name):
    """82 x 40, unten mittig auf 225/46."""
    rahmen = [(13, 2), (69, 2), (77, 38), (5, 38)]
    d.polygon(rahmen, fill=RAHMEN if name == "offen" else (120, 92, 82), outline=BALKEN_TIEF)
    if name == "zu":
        for x in (26, 41, 56):
            d.line((x, 3, x + (x - 41) // 8, 37), fill=BALKEN_TIEF)
        d.rectangle((38, 30, 44, 33), fill=(96, 92, 108))
    d.rectangle((1, 36, 81, 39), fill=RAHMEN if name == "offen" else (150, 116, 96), outline=BALKEN_TIEF)


def _luke_glut(im, d, name):
    if name == "offen":  # der Himmel leuchtet selber
        im.alpha_composite(verlauf(52, 30, (30, 40, 92), (84, 104, 168)), (15, 5))
        flocken(im, (17, 7, 65, 33), 14, 5)


def _licht(im, d, name):
    """112 x 106, oben an der Luke, unten am Boden: die Säule aus kaltem Licht."""
    if name == "aus":
        return
    a = neu(112, 106)
    ImageDraw.Draw(a).polygon([(34, 0), (78, 0), (111, 105), (0, 105)], fill=(176, 208, 255, 44))
    b = neu(112, 106)
    ImageDraw.Draw(b).polygon([(42, 0), (70, 0), (86, 105), (24, 105)], fill=(196, 222, 255, 38))
    im.alpha_composite(a)
    im.alpha_composite(b)


def _flocken(im, d, name):
    flocken(im, (2, 2, 62, 72), 20, 9)


def _koffer_bild(b, h, farbe):
    im = neu(b, h + 4)
    d = ImageDraw.Draw(im)
    t = dunkler(farbe, 0.55)
    d.arc((b // 2 - 6, 0, b // 2 + 6, 9), 180, 360, fill=t, width=2)
    d.rounded_rectangle((0, 4, b - 1, h + 3), 2, fill=farbe, outline=t)
    d.line((2, 5, b - 3, 5), fill=misch(farbe, (255, 255, 255), 0.35))
    for x in (b // 5, b - b // 5 - 3):
        d.rectangle((x, 4, x + 3, h + 3), fill=dunkler(farbe, 0.75))
        d.rectangle((x, h // 2 + 2, x + 3, h // 2 + 5), fill=GOLD[2], outline=GOLD[0])
    return im


def _wackelstriche(d, b, y):
    for dy in (0, 7):
        d.line((0, y + dy, 2, y + dy - 3), fill=(236, 226, 200))
        d.line((b - 1, y + dy, b - 3, y + dy - 3), fill=(236, 226, 200))


def _koffer(im, d, name):
    """50 x 54: zwei übereinander."""
    schief = 2 if name == "wackelt" else 0
    im.alpha_composite(_koffer_bild(40, 24, (150, 88, 66)), (5, 26))
    oben = _koffer_bild(32, 18, (92, 116, 128))
    if schief:
        oben = oben.rotate(9, expand=True)
    im.alpha_composite(oben, (9, 26 - oben.height + 4 - schief))
    if schief:
        _wackelstriche(ImageDraw.Draw(im), 50, 14)


def _koffer2(im, d, name):
    """44 x 34."""
    k = _koffer_bild(34, 24, (166, 132, 82))
    if name == "wackelt":
        k = k.rotate(-8, expand=True)
    im.alpha_composite(k, ((44 - k.width) // 2, 34 - k.height - (2 if name == "wackelt" else 0)))
    if name == "wackelt":
        _wackelstriche(ImageDraw.Draw(im), 44, 14)


def _schirm_zu(farbe):
    im = neu(9, 44)
    d = ImageDraw.Draw(im)
    t = dunkler(farbe, 0.55)
    d.arc((2, 0, 8, 6), 180, 360, fill=BALKEN_TIEF, width=2)
    d.line((3, 3, 3, 14), fill=BALKEN_TIEF, width=2)
    d.polygon([(0, 14), (7, 14), (4, 42), (3, 42)], fill=farbe, outline=t)
    d.line((2, 16, 3, 36), fill=misch(farbe, (255, 255, 255), 0.35))
    return im


def _schirme(im, d, name):
    """46 x 48: drei zusammengeklappte, die an der Wand lehnen."""
    for i, f in enumerate(((190, 78, 76), (84, 124, 176), (214, 164, 82))):
        a = _schirm_zu(f)
        if name == "wackelt":
            a = a.rotate((10, -6, -12)[i], expand=True)
        im.alpha_composite(a, (10 + i * 9 + (-4, 0, 1)[i] * (name == "wackelt"), 48 - a.height - 1))
    if name == "wackelt":
        _wackelstriche(ImageDraw.Draw(im), 46, 18)


def _zelt(im, d, name):
    """44 x 36: zusammengelegt."""
    s = 2 if name == "wackelt" else 0
    d.polygon([(4, 34), (12 + s, 6 + s), (22, 12 - s), (32 + s, 4 + s), (39, 34)], fill=(126, 142, 106), outline=(70, 82, 62))
    d.line((12 + s, 8 + s, 18, 32), fill=(160, 176, 134))
    d.line((32 + s, 6 + s, 26, 32), fill=(96, 110, 82))
    schreibe(im, 21 + s // 2, 21, "ZELT", (232, 226, 196), mitte=True)
    if name == "wackelt":
        _wackelstriche(ImageDraw.Draw(im), 44, 14)


def _socken(im, x, y, b, h, saat, anzahl):
    r = random.Random(saat)
    d = ImageDraw.Draw(im)
    for _ in range(anzahl):
        u = r.uniform(-1, 1)
        px, py = x + u * b, y - r.random() * h * (1 - u * u) - 1
        f = r.choice(SOCKEN)
        t = dunkler(f, 0.6)
        s = r.choice((-1, 1))
        d.rounded_rectangle((px, py - 3, px + 8, py + 1), 1, fill=f, outline=t)
        d.rectangle((px + (6 if s > 0 else 0), py - 6, px + (9 if s > 0 else 3), py - 2), fill=f, outline=t)
        d.line((px + (6 if s > 0 else 0), py - 5, px + (9 if s > 0 else 3), py - 5), fill=(250, 246, 236))


def _steife_socke(d, x, y, art, farbe, spiegel):
    """Eine gefrorene Socke mit geraden Kanten und Reif obenauf. x, y: links unten."""
    form = {"liegt": [(0, -5), (9, -5), (9, -9), (13, -9), (13, 0), (0, 0)],
            "steht": [(2, 0), (2, -13), (7, -13), (7, -5), (12, -5), (12, 0)],
            "kippt": [(0, -2), (7, -12), (12, -9), (8, -3), (13, -1), (11, 3), (5, 0)]}[art]
    punkte = [(x + (13 - a if spiegel else a), min(27, y + b)) for a, b in form]
    d.polygon(punkte, fill=farbe, outline=dunkler(farbe, 0.5))
    oben = sorted(punkte, key=lambda p: (p[1], p[0]))[:2]
    d.line(sorted(oben), fill=(236, 246, 255))  # Reif
    d.point((x + 6, y - 2), fill=(236, 246, 255))


def _nest(im, d, name):
    """76 x 28. hart: steife Socken, flach und kantig. weich: ein hoher Bausch mit Mulde."""
    if name == "hart":  # stocksteif: sie stehen weg, wie sie gerade gefroren sind
        r = random.Random(5)
        for x, y, art in ((3, 27, "liegt"), (15, 27, "steht"), (24, 27, "liegt"), (38, 27, "kippt"), (49, 27, "liegt"), (61, 27, "steht"),
                          (8, 21, "kippt"), (27, 21, "liegt"), (44, 21, "steht"), (55, 21, "kippt"), (18, 15, "liegt"), (36, 15, "liegt")):
            f = SOCKEN[r.randrange(len(SOCKEN))]
            _steife_socke(d, x, y, art, f, x % 2 == 0)
    else:
        _socken(im, 34, 27, 30, 19, 5, 70)
        d = ImageDraw.Draw(im)
        d.ellipse((20, 8, 56, 17), fill=(96, 66, 72))  # die Mulde
        d.arc((20, 8, 56, 17), 0, 180, fill=(250, 246, 236))


def _laterne(im, d, name):
    """16 x 22. steht am Boden, brennt oder ist aus, oder wird am Bügel getragen."""
    a = laterne(name != "aus")
    if name != "getragen":
        im.alpha_composite(a, (3, 10))
    else:  # an einer Pfote hochgehalten, mit Schein
        d.line((2, 2, 7, 5), fill=(150, 120, 100), width=2)
        im.alpha_composite(a, (3, 4))
        for x, y in ((0, 12), (14, 10), (13, 19), (1, 19)):
            d.point((x, y), fill=(255, 230, 150))


def _laterne_glut(im, d, name):
    if name != "aus":
        im.alpha_composite(laterne(), (3, 10 if name == "steht" else 4))


def _hut(im, d, name):
    """18 x 16: Muffins Hut auf dem Weg nach oben."""
    if name == "da":
        im.alpha_composite(magierhut(), (0, 0))


def _patschen(im, d, name):
    """26 x 6: ordentlich nebeneinander, die Spitzen nach vorne."""
    if name == "da":
        patschen(d, 1, 5, 11)
        patschen(d, 14, 5, 11)


def _dach(im, d, name):
    """172 x 104, unten mittig auf 245/148: Koffer als Wände, Zelt und Schirme als Dach, drinnen ist Nacht."""
    if name == "weg":
        return
    ox, oy = -160 + 86, -44  # gezeichnet in den Maßen des Entwurfs (Mitte bei x 160)

    def p(x, y):
        return (x + ox, y + oy)

    d.polygon([p(118, 146), p(118, 104), p(160, 72), p(202, 104), p(202, 146)], fill=(38, 28, 52))
    for x, y, b, h, f in ((104, 147, 30, 20, (150, 88, 66)), (108, 124, 26, 17, (92, 116, 128)), (216, 147, 32, 20, (166, 132, 82)),
                          (212, 124, 26, 17, (150, 100, 120))):
        k = _koffer_bild(b, h, f)
        im.alpha_composite(k, p(x - k.width // 2, y - k.height))
    d = ImageDraw.Draw(im)
    d.polygon([p(*a) for a in ((96, 108), (158, 66), (164, 66), (226, 108), (220, 113), (162, 76), (158, 76), (102, 113))],
              fill=(126, 142, 106), outline=(60, 72, 56))
    d.line((p(98, 107), p(158, 67)), fill=(176, 192, 146))
    for x, y, b, f in ((100, 113, 40, (190, 78, 76)), (221, 113, 40, (84, 124, 176)), (124, 98, 42, (214, 164, 82)),
                       (197, 98, 42, (150, 100, 160)), (146, 83, 40, (92, 150, 132)), (175, 83, 40, (214, 120, 90))):
        s = _schirm_offen(b, f)
        im.alpha_composite(s, p(x - s.width // 2, y - s.height))
    if name == "hut":
        im.alpha_composite(magierhut(), p(152, 50))


def _schirm_offen(b, farbe):
    """Aufgespannt, von vorne."""
    h = b // 2
    im = neu(b, h + 4)
    d = ImageDraw.Draw(im)
    t = dunkler(farbe, 0.55)
    d.line((b // 2, 0, b // 2, 4), fill=t)
    d.pieslice((0, 3, b - 1, 3 + 2 * h), 180, 360, fill=farbe, outline=t)
    n = 5
    for i in range(n):  # Bogen am Saum ausschneiden
        x0 = i * (b - 1) / n
        d.pieslice((x0, h - 2, x0 + (b - 1) / n, h + 8), 180, 360, fill=(0, 0, 0, 0), outline=t)
    for i in range(1, n):
        d.line((b // 2, 4, i * (b - 1) / n, h), fill=dunkler(farbe, 0.76))
    d.rectangle((0, h + 2, b, h + 4), fill=(0, 0, 0, 0))
    d.arc((4, 6, b - 5, 2 * h), 200, 262, fill=misch(farbe, (255, 255, 255), 0.45))
    return im


def _zzz(im, d, name):
    """24 x 26: eins, zwei, drei Z, die aufsteigen."""
    if name == "weg":
        return
    for i, (x, y) in enumerate(((16, 19), (10, 12), (5, 3))[: int(name)]):
        schreibe(im, x, y, "Z", ((150, 160, 214), (176, 186, 232), (206, 214, 250))[i], umriss=(46, 40, 86))


def dinge():
    return {
        "tuer-dachboden": zustaende(34, 68, _tuer, ("zu", "offen")),
        "luke": zustaende(82, 40, _luke, ("offen", "zu"), _luke_glut),
        "licht": zustaende(112, 106, _licht, ("an", "aus")),
        "flocken-boden": zustaende(64, 74, _flocken, ("steht",)),
        "koffer": zustaende(50, 54, _koffer, ("links", "wackelt")),
        "schirme": zustaende(46, 48, _schirme, ("zu", "wackelt")),
        "koffer2": zustaende(44, 34, _koffer2, ("liegt", "wackelt")),
        "zelt": zustaende(44, 36, _zelt, ("liegt", "wackelt")),
        "nest": zustaende(76, 28, _nest, ("hart", "weich")),
        "bilch": bilch_zustaende(),
        "laterne": zustaende(16, 22, _laterne, ("steht", "getragen", "aus"), _laterne_glut),
        "hut": zustaende(18, 16, _hut, ("weg", "da")),
        "patschen": zustaende(26, 6, _patschen, ("weg", "da")),
        "dach": zustaende(172, 104, _dach, ("weg", "ohne", "hut")),
        "sterne": {"weg": neu(52, 30), **{str(i): sternbild(i) for i in range(ANZAHL)}},
        # Bei Brownie stehen sie in der offenen Luke, „danach“ bleibt
        "sterne-luke": {"weg": neu(52, 30), **{str(i): b for i, b in enumerate(LUKE_FOLGE)}, "danach": LUKE_FOLGE[-1]},
        "zzz": zustaende(24, 26, _zzz, ("weg", "1", "2", "3")),
        "stab": {"c2": liegender_stab("c2")},
    }
