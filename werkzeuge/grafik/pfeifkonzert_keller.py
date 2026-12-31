"""Das Amt der Kellerasseln, 480 x 150, einmal hell und einmal finster."""
from PIL import ImageDraw
from figuren import h as rausch
from pfeifkonzert_leute import ASSEL, BEIN, SCHIRM, assel, oberassel
from pfeifkonzert_mittel import CREME, GOLD, TINTE, beleuchte, breite, dunkler, liegender_stab, misch, neu, note, schreibe, zustaende

NAME = "keller"
B, H = 480, 150
LICHT = dict(umgebung=(0.46, 0.44, 0.6), lampen=[(90, 30, 210, (1, 0.82, 0.5), 0.95), (320, 56, 170, (1, 0.86, 0.6), 0.45)])
FINSTER = dict(umgebung=(0.11, 0.11, 0.2), lampen=[(90, 26, 26, (0.55, 0.65, 1.0), 0.45)])
LICHT_JE = {"oberassel": dict(umgebung=(0.38, 0.36, 0.5), lampen=LICHT["lampen"]), "birne-glanz": FINSTER}
OHNE_LICHT = {"formular"}

LADE, LADE_HELL, LADE_TIEF = (150, 112, 82), (190, 148, 108), (98, 68, 56)
PAPIER = ((250, 246, 236), (246, 206, 210), (198, 218, 240))
GELB = (244, 216, 124)
ROT = (188, 52, 56)
# die Ladenwand: 18 x 9 Laden, die vom F ist die zehnte in der fünften Reihe
WAND_X, WAND_Y, SPALTEN, ZEILEN, LB, LH = 172, 8, 18, 9, 17, 12
# Ecke links oben des Überzugs über der Wand (312 x 110, unten mittig auf 325/112)
UEBER_X, UEBER_Y = 169, 2


def _lade(d, x, y):
    d.rectangle((x, y, x + 14, y + 9), fill=LADE, outline=LADE_TIEF)
    d.line((x + 1, y + 1, x + 13, y + 1), fill=LADE_HELL)
    d.rectangle((x + 4, y + 3, x + 10, y + 5), fill=(222, 208, 180))
    d.point((x + 7, y + 7), fill=GOLD[2])


def _mauer(grund, saat):
    im = neu(B, H, dunkler(grund, 0.86))
    d = ImageDraw.Draw(im)
    for zeile, y in enumerate(range(0, H, 14)):
        x = -(zeile % 2) * 12
        while x < B:
            breit = 18 + int(rausch(x, y, saat) * 14)
            ton = misch(grund, (255, 255, 255), rausch(x, y, saat + 1) * 0.16) if rausch(x, y, saat + 2) > 0.4 else dunkler(grund, 0.94)
            d.rounded_rectangle((x, y, x + breit - 2, y + 12), 3, fill=ton)
            d.line((x + 2, y + 1, x + breit - 5, y + 1), fill=misch(grund, (255, 255, 255), 0.3))
            x += breit
    return im


def _raum():
    im = _mauer((142, 142, 152), 31)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 128, B, H), fill=(112, 106, 114))
    d.line((0, 128, B, 128), fill=(72, 64, 80))
    for x in range(0, B + 20, 26):
        d.line((x, 129, x - 14, H), fill=(94, 88, 98))
    d.rectangle((WAND_X - 4, 3, B, 117), fill=(112, 78, 60), outline=(70, 46, 44))
    d.rectangle((WAND_X - 4, 117, B, 128), fill=(90, 62, 52), outline=(70, 46, 44))  # Sockel
    for z in range(ZEILEN):
        for s in range(SPALTEN):
            _lade(d, WAND_X + s * LB, WAND_Y + z * LH)
    # Rohre an der Mauer
    d.line((40, 0, 40, 52), fill=(96, 92, 108), width=3)
    d.line((40, 52, 72, 52), fill=(96, 92, 108), width=3)
    d.line((72, 52, 72, 0), fill=(96, 92, 108), width=3)
    return im


def kulissen():
    return {"keller-hell": beleuchte(_raum(), **LICHT), "keller-finster": beleuchte(_raum(), **FINSTER)}


def _wand(im, d, name):
    if name == "zu":
        return
    for z in range(ZEILEN):
        for s in range(SPALTEN):
            x, y = WAND_X + s * LB - UEBER_X, WAND_Y + z * LH - UEBER_Y
            if name == "offen":  # herausgezogen: Loch dahinter, vorne die Lade mit Papier
                d.rectangle((x, y, x + 14, y + 9), fill=(52, 32, 34))
                raus = 2 + int(rausch(s, z, 5) * 3)
                d.polygon([(x, y + raus), (x + 2, y + 2), (x + 13, y + 2), (x + 14, y + raus)], fill=LADE_TIEF)
                if rausch(s, z, 6) > 0.35:
                    f = PAPIER[int(rausch(s, z, 7) * 3)]
                    d.polygon([(x + 3, y + raus), (x + 5, y + raus - 3), (x + 11, y + raus - 2), (x + 11, y + raus)], fill=f, outline=dunkler(f, 0.6))
                d.rectangle((x - 1, y + raus, x + 14, y + raus + 6), fill=LADE, outline=LADE_TIEF)
                d.line((x, y + raus + 1, x + 13, y + raus + 1), fill=LADE_HELL)
                d.point((x + 7, y + raus + 4), fill=GOLD[2])
            else:  # ordentlich: jede beschriftet
                d.rectangle((x + 3, y + 2, x + 11, y + 6), fill=(255, 252, 240), outline=(150, 128, 112))
                d.line((x + 4, y + 4, x + 6 + int(rausch(s, z, 2) * 4), y + 4), fill=(70, 60, 90))


def _die_lade(im, d, name):
    """22 x 22, die Lade selbst bei x 4, y 10: genau über der in der Kulisse."""
    if name == "zu":
        _lade(d, 4, 10)
        return
    d.rectangle((4, 10, 18, 19), fill=(52, 32, 34))
    if name == "offen":
        d.polygon([(2, 15), (5, 11), (17, 11), (20, 15)], fill=(58, 36, 40), outline=LADE_TIEF)
        d.polygon([(5, 15), (6, 12), (16, 12), (17, 15)], fill=(214, 224, 244))  # Durchschlagpapier
        d.rectangle((1, 15, 20, 21), fill=(206, 156, 104), outline=(96, 56, 40))
        d.line((2, 16, 19, 16), fill=(238, 196, 140))
        d.rectangle((8, 16, 13, 20), fill=CREME)
        schreibe(im, 10, 16, "F", TINTE)
    else:  # klingt: sie wackelt
        k = -1 if name == "klingt1" else 1
        d.polygon([(4, 10 + k), (18, 10 - k), (18, 19 - k), (4, 19 + k)], fill=(206, 156, 104), outline=(96, 56, 40))
        d.rectangle((8, 13, 14, 15), fill=(238, 224, 196))
        d.point((11, 17), fill=GOLD[3])


def _die_lade_glut(im, d, name):
    if name.startswith("klingt"):
        k = 0 if name == "klingt1" else 2
        note(im, 17, 8 - k)
        note(im, 0, 7 + k)
        for a, b in ((2, 13), (2, 17), (20, 13), (20, 17)):
            d.line((a - (1 if a < 10 else 0), b, a + (0 if a < 10 else 1), b), fill=GOLD[3])


def _asselreihe(im, d, name):
    """Sechzig Stück, die den ganzen Dienst hinter den Schaltern verbracht haben."""
    wach = name == "wach"
    stueck = [assel(augen="offen" if wach else "zu", schritt=s) for s in (1, 2)]
    for reihe in range(3):
        for i in range(20):
            x = i * 14 + (reihe % 2) * 6 + int(rausch(i, reihe, 3) * 3)
            y = 2 + reihe * 8 + (0 if not wach else -int(rausch(i, reihe, 4) * 3))
            a = stueck[(i + reihe) % 2]
            im.alpha_composite(a, (min(x, 300 - 22), y + 1))


def _asselreihe_glut(im, d, name):
    if name != "schlaeft":
        return
    for x in (30, 108, 196, 262):
        for i, (dx, dy) in enumerate(((0, 8), (6, 3))):
            schreibe(im, x + dx, dy, "Z", ((176, 186, 232), (214, 222, 252))[i], umriss=(54, 52, 96))


def _beamte(im, d, name):
    """Die Diensthabenden hinter den Schaltern."""
    if name == "weg":
        return
    for x in (2, 30, 92, 162):
        im.alpha_composite(assel(), (x, 3))


def _schild(im, d, name):
    for x in (14, 97):
        d.line((x, 0, x, 4), fill=(150, 120, 90))
    d.rectangle((0, 4, 111, 15), fill=CREME, outline=TINTE)
    schreibe(im, 56, 8, "PARTEIENVERKEHR BIS 17:50", (150, 46, 52), mitte=True)


def _schalter(nr):
    def male(im, d, name):
        d.rectangle((3, 4, 62, 43), fill=(142, 88, 76), outline=(84, 48, 50))
        for r in range(5):
            for k in range(-1, 6):
                bx = 3 + k * 13 + (r % 2) * 6
                a, e = max(bx, 4), min(bx + 11, 61)
                if e > a:
                    d.rectangle((a, 10 + r * 7, e, 15 + r * 7), fill=(172, 108, 90))
        d.rectangle((0, 0, 65, 6), fill=(176, 128, 86), outline=(84, 48, 50))
        d.line((1, 1, 64, 1), fill=(222, 172, 118))
        d.ellipse((27, 8, 39, 20), fill=CREME, outline=TINTE)
        schreibe(im, 34 if nr != 1 else 33, 12, str(nr), TINTE, mitte=True)
        d = ImageDraw.Draw(im)
        d.rectangle((17, 23, 49, 40), fill=(52, 36, 44), outline=(84, 48, 50))
        if name == "zu":  # der Rollladen ist unten
            for y in range(24, 40, 3):
                d.line((18, y, 48, y), fill=(150, 156, 170))
                d.line((18, y + 1, 48, y + 1), fill=(112, 116, 134))
            d.rectangle((30, 37, 36, 39), fill=(206, 210, 220))
        else:  # oben: dahinter wird gejausnet
            for y in (24, 26):
                d.line((18, y, 48, y), fill=(150, 156, 170))
            im.alpha_composite(assel(), (22, 27))
            d.ellipse((17, 31, 25, 37), fill=(214, 168, 100), outline=(130, 90, 56))  # die Jause
            d.point([(27, 38), (29, 37), (24, 39)], fill=(236, 200, 140))
        d.rectangle((15, 40, 51, 42), fill=(176, 128, 86), outline=(84, 48, 50))
    return male


def _oberassel(im, d, name):
    im.alpha_composite(oberassel(name))


def _birne(im, d, name):
    d.line((10, 0, 10, 16), fill=(40, 34, 48))
    d.polygon([(1, 25), (19, 25), (14, 16), (6, 16)], fill=(74, 158, 96), outline=(36, 76, 60))
    if name == "aus":
        d.ellipse((6, 23, 14, 32), fill=(120, 116, 134), outline=(70, 66, 88))
        d.point((8, 26), fill=(206, 210, 230))


def _birne_glut(im, d, name):
    if name == "an":
        d.ellipse((6, 23, 14, 32), fill=(255, 244, 190), outline=(230, 180, 90))
        d.point([(9, 26), (8, 27)], fill=(255, 255, 255))
        for a, b, c, e in ((1, 30, 4, 29), (19, 30, 16, 29), (3, 34, 5, 32), (17, 34, 15, 32)):
            d.line((a, b, c, e), fill=(255, 220, 120))
    elif name == "glanz":  # im Finstern spiegelt nur das Glas ein bisserl
        d.ellipse((6, 23, 14, 32), outline=(76, 82, 130))
        d.line([(8, 27), (8, 26), (9, 25)], fill=(200, 214, 255))
        d.point((12, 30), fill=(132, 146, 210))


def _akten(d, x, unten, hoehe, saat):
    """Ein Stapel Akten mit Unterkante unten."""
    y, i = unten, 0
    while y > unten - hoehe:
        f = PAPIER[int(rausch(i, saat, 1) * 3)]
        dx = int(rausch(i, saat, 2) * 6) - 3
        d.rectangle((x + dx, y - 5, x + 32 + dx, y), fill=f, outline=dunkler(f, 0.6))
        d.line((x + dx + 2, y - 2, x + dx + 30, y - 2), fill=dunkler(f, 0.82))
        if i % 3 == 1:  # ein Aktendeckel dazwischen
            d.rectangle((x + dx - 1, y - 5, x + 33 + dx, y - 4), fill=(186, 140, 96))
        y -= 6
        i += 1


def _berg(im, d, name):
    """80 x 98. steht: am Boden im Weg. schwebt: darunter kann man durch. daneben: links vom Weg."""
    if name == "steht":
        _akten(d, 25, 95, 70, 3)
        _akten(d, 6, 95, 20, 4)
        _akten(d, 43, 95, 32, 5)
    elif name.startswith("schwebt"):
        hoch = 0 if name == "schwebt1" else 2
        _akten(d, 23, 56 - hoch, 52, 3)
        for x, y in ((14, 62), (60, 60), (32, 66), (50, 70)):
            d.line((x, y - hoch, x, y + 3 - hoch), fill=(214, 224, 255))
    else:  # gelandet, neben dem Weg
        _akten(d, 3, 95, 34, 6)
        _akten(d, 4, 60, 12, 7)


def _berg_glut(im, d, name):
    if name.startswith("schwebt"):
        note(im, 8, 30, (196, 226, 255), (50, 60, 110))
        note(im, 66, 20, (196, 226, 255), (50, 60, 110))


def _assel(im, d, name):
    """28 x 22, unten mittig, schaut nach links."""
    if name.startswith("geht"):
        im.alpha_composite(assel(schritt=1 if name == "geht1" else 2), (3, 9))
    elif name.startswith("traegt"):
        schritt = 1 if name == "traegt1" else 2
        im.alpha_composite(assel(schritt=schritt), (3, 9))
        for i in range(3):
            f = PAPIER[i]
            y = 9 - i * 3 - (1 if schritt == 2 else 0)
            d.rectangle((10 + i % 2, y, 23 + i % 2, y + 2), fill=f, outline=dunkler(f, 0.6))
    else:  # aufrecht: sitzt und schaut auf die leeren Hände, oder klatscht
        d.line((13, 20, 6, 21), fill=BEIN, width=2)
        d.line((17, 20, 10, 21), fill=BEIN, width=2)
        gross = assel(schritt=0).rotate(-90, expand=True)  # Kopf nach oben
        im.alpha_composite(gross, (9, 0))
        d = ImageDraw.Draw(im)
        if name == "sitzt":
            for y in (11, 14):
                d.line([(12, y), (7, y + 2), (4, y + 1)], fill=BEIN)
        else:
            for y in (10, 13, 16):
                d.line([(12, y), (7, y), (5, y - 2)], fill=BEIN)
            for x, y in ((1, 6), (0, 11), (2, 16)):
                d.line((x, y, x + 2, y + 1), fill=(255, 236, 160))


def _zettel(im, d, name):
    if name == "weg":
        return
    for i, (x, y) in enumerate(((1, 5), (9, 3), (17, 6), (23, 2), (13, 7))):
        f = PAPIER[i % 3]
        d.polygon([(x, y + 1), (x + 8, y), (x + 10, y + 3), (x + 2, y + 4)], fill=f, outline=dunkler(f, 0.6))


def _gelb(im, d, name):
    if name == "weg":
        return
    d.polygon([(1, 3), (21, 1), (23, 12), (3, 13)], fill=GELB, outline=dunkler(GELB, 0.5))
    schreibe(im, 6, 5, "A 38", (92, 66, 48))


def _formular(im, d, name):
    """92 x 52, das Formular groß zum Lesen."""
    if name == "weg":
        return
    d.polygon([(1, 7), (81, 1), (87, 41), (6, 49)], fill=GELB, outline=TINTE)
    for y in (0, 5):
        d.line((8, 14 + y, 46 - y * 3, 11 + y), fill=dunkler(GELB, 0.66))
    schreibe(im, 58, 8, "A 38", TINTE)
    d = ImageDraw.Draw(im)
    if name == "leer":
        for y in (26, 32, 38):
            d.line((12, y, 72 - y // 3, y - 4), fill=dunkler(GELB, 0.66))
        return
    text = "BEWILLIGT" if name == "bewilligt" else "ABGELEHNT"
    if name == "bewilligt":
        d.line((63, 11, 75, 9), fill=ROT)  # die 38 ist durchgestrichen
    for rand in (0, 2):  # der Stempel sitzt schief: Buchstaben gerade, je drei einen Pixel höher
        d.polygon([(12 + rand, 27 + rand), (76 - rand, 23 + rand), (76 - rand, 39 - rand), (12 + rand, 43 - rand)], outline=ROT)
    x = 44 - breite(text) // 2
    for i, z in enumerate(text):
        schreibe(im, x, 33 - i // 3, z, ROT)
        x += breite(z) + 1


def _blatt(im, d, name):
    if name == "weg":
        return
    f = PAPIER[{"1": 0, "2": 1, "3": 2}[name]]
    s = {"1": -3, "2": 3, "3": -2}[name]
    y = 3 if s < 0 else 1
    d.polygon([(1, y), (11, y + s), (11, y + s + 8), (1, y + 8)], fill=f, outline=dunkler(f, 0.62))
    for k in (2, 5):
        d.line((3, y + k + s // 3, 9, y + k + s * 2 // 3), fill=dunkler(f, 0.72))


def _kellerstiege(im, d, name):
    """Die Stiege hinauf ins Vorzimmer, oben die Tür. 44 x 112."""
    d.rectangle((2, 0, 30, 44), fill=(78, 56, 62), outline=(120, 92, 92))
    d.rectangle((6, 4, 26, 44), fill=(86, 118, 104), outline=(48, 72, 66))
    d.ellipse((21, 24, 24, 27), fill=GOLD[2], outline=GOLD[0])
    for i in range(8):
        y = 44 + i * 8.5
        d.rectangle((0, y, 30 + i * 2, 111), fill=misch((128, 92, 72), (50, 34, 48), 0.5 - i * 0.05))
        d.rectangle((0, y, 30 + i * 2, y + 2), fill=(178, 132, 92))


def dinge():
    return {
        "kellerstiege": zustaende(46, 112, _kellerstiege, ("da",)),
        "wand": zustaende(312, 110, _wand, ("zu", "offen", "ordentlich")),
        "lade": zustaende(22, 22, _die_lade, ("zu", "klingt1", "klingt2", "offen"), _die_lade_glut),
        "asselreihe": zustaende(300, 32, _asselreihe, ("schlaeft", "wach"), _asselreihe_glut),
        "beamte": zustaende(186, 16, _beamte, ("da", "weg")),
        "schild": zustaende(112, 16, _schild, ("da",)),
        **{f"schalter{n}": zustaende(66, 44, _schalter(n), ("zu", "offen")) for n in (1, 2, 3)},
        "oberassel": zustaende(40, 46, _oberassel, ("steht", "stempelt", "weich", "ohne")),
        "birne": zustaende(20, 36, _birne, ("aus", "an", "glanz"), _birne_glut),
        "berg": zustaende(80, 98, _berg, ("steht", "schwebt1", "schwebt2", "daneben"), _berg_glut),
        "zettel": zustaende(36, 12, _zettel, ("liegt", "weg")),
        "gelb": zustaende(24, 14, _gelb, ("liegt", "weg")),
        "assel": zustaende(28, 22, _assel, ("geht1", "geht2", "traegt1", "traegt2", "sitzt", "klatscht")),
        "formular": zustaende(92, 52, _formular, ("leer", "abgelehnt", "bewilligt", "weg")),
        "blatt": zustaende(12, 14, _blatt, ("1", "2", "3", "weg")),
        "stab": {**{t: liegender_stab(t) for t in ("f", "a")}, "weg": neu(26, 12)},
    }
