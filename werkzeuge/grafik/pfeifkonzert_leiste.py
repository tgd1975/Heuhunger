"""Die Leiste unten mit den acht Klangstäben, das Pfeifheft und alles, was darüber schwebt. Ohne Raumlicht, ohne Texte."""
from PIL import Image, ImageDraw
from pfeifkonzert_mittel import B, CREME, GOLD, TINTE, TOENE, klangstab, misch, neu, note, schreibe

SCHRITT = 28
BRAUN, BLASS = (150, 128, 112), (206, 190, 170)
DECKEL, SCHATTEN = (92, 58, 92), (30, 20, 34)
HINTEN = (150, 104, 62)  # hinter dem, was gerade klingt oder offen ist
ROSA = (214, 120, 128)


def grund():
    """pfeifkonzert-leiste.png, 320 x 30: Brett, Holzleiste und acht Fäden."""
    im = neu(B, 30, (40, 28, 40))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, B, 3), fill=(120, 78, 52))
    d.line((0, 0, B, 0), fill=(176, 122, 78))
    d.line((0, 4, B, 4), fill=(24, 16, 28))
    for i in range(len(TOENE)):
        x = i * SCHRITT + 14
        d.line((x, 3, x, 5), fill=(196, 150, 92))
    return im


def _stange(i, ton, art):
    """24 x 30, unten mittig auf (i * 28 + 14, 180). Der Stab hängt ab y 5."""
    im = neu(24, 30)
    d = ImageDraw.Draw(im)
    x, lang = 7, 23 - i
    buchstabe = ton[0].upper()
    if art == "grau":  # fehlt: nur der gestrichelte Platz, wo er hängen sollte
        farbe = (124, 114, 144)
        for y in range(5, 5 + lang, 4):
            d.line((x, y, x, min(y + 1, 4 + lang)), fill=farbe)
            d.line((x + 10, y, x + 10, min(y + 1, 4 + lang)), fill=farbe)
        for a in range(x, x + 11, 4):
            d.line((a, 5, min(a + 1, x + 10), 5), fill=farbe)
            d.line((a, 4 + lang, min(a + 1, x + 10), 4 + lang), fill=farbe)
        d.point((x + 5, 7), fill=farbe)
        return im
    if art == "leuchtet":
        d.rounded_rectangle((x - 4, 5, x + 14, min(29, 6 + lang)), 3, fill=HINTEN)
    stab = klangstab(buchstabe, lang, True, 11)
    if art == "leuchtet":
        hell = Image.new("RGBA", stab.size, (255, 250, 214, 255))
        heller = Image.blend(stab, hell, 0.3)
        heller.putalpha(stab.getchannel("A"))
        stab = heller
        schreibe(stab, 4, lang - 8, buchstabe, GOLD[0])
    im.alpha_composite(stab, (x, 5))
    d = ImageDraw.Draw(im)
    if art == "leuchtet":  # Schallstriche links und rechts
        for y, weit in ((10, 0), (15, 1), (20, 0)):
            d.line((1 - weit, y, 2, y), fill=GOLD[3])
            d.line((21, y, 22 + weit, y), fill=GOLD[3])
    elif art == "schein":  # ein gepunkteter Schein rundherum, mit vier Strahlen
        links, rechts, unten = x - 3, x + 13, min(29, 6 + lang)
        for y in range(6, unten - 1, 2):
            d.point([(links, y), (rechts, y)], fill=GOLD[3])
        for a in range(links + 2, rechts - 1, 2):
            d.point((a, unten), fill=GOLD[3])
        for a, b, c, e in ((1, 6, 3, 8), (23, 6, 21, 8), (1, unten + 1, 3, unten - 1), (23, unten + 1, 21, unten - 1)):
            d.line((a, b, c, min(29, e)), fill=GOLD[2])
    return im


def _kasterl(voll):
    im = neu(12, 13)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, 11, 12), 2, fill=GOLD[2] if voll else (62, 46, 62), outline=GOLD[0] if voll else (120, 92, 92))
    return im


def _heftknopf(art):
    """40 x 28, das Heft darin ab (4, 5)."""
    im = neu(40, 28)
    d = ImageDraw.Draw(im)
    x, y = 4, 5
    if art == "offen":
        d.rounded_rectangle((0, 3, 38, 27), 3, fill=HINTEN)
    d.rectangle((x, y + 1, x + 30, y + 19), fill=DECKEL, outline=SCHATTEN)
    for r in (0, 15):
        d.rectangle((x + 1 + r, y, x + 14 + r, y + 17), fill=CREME, outline=BRAUN)
        for k in range(3):
            d.line((x + 3 + r, y + 4 + k * 4, x + 11 + r - k, y + 4 + k * 4), fill=(170, 150, 140))
    d.line((x + 15, y, x + 15, y + 18), fill=(120, 96, 92))
    if art == "glanz":  # etwas Neues steht drin
        for a, b in ((3, 4), (36, 6), (30, 25), (19, 2)):
            d.line((a - 3, b, a + 3, b), fill=GOLD[3])
            d.line((a, b - 3, a, b + 2), fill=GOLD[3])
            d.point((a, b), fill=(255, 255, 255))
    return im


def _ecke(art):
    im = neu(8, 8)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, 7, 2), fill=GOLD[0])
    d.rectangle((0, 0, 2, 7), fill=GOLD[0])
    d.line((1, 1, 6, 1), fill=GOLD[3])
    d.line((1, 1, 1, 6), fill=GOLD[3])
    if art in ("ro", "ru"):
        im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if art in ("lu", "ru"):
        im = im.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    return im


def _note1():
    im = neu(8, 8)
    note(im, 1, 6)
    return im


def _note2():
    """Zwei Achtel am Balken."""
    im = neu(12, 10)
    d = ImageDraw.Draw(im)
    pix = ["..#######", "..#######", "..#.....#", "..#.....#", "..#.....#", "###...###", "###...###"]
    menge = {(1 + c, 1 + r) for r, z in enumerate(pix) for c, p in enumerate(z) if p == "#"}
    for a, b in menge:
        for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if (a + i, b + j) not in menge:
                d.point((a + i, b + j), fill=(92, 56, 40))
    d.point(sorted(menge), fill=(255, 232, 140))
    return im


def _heftseite():
    """278 x 140: das offene Heft. Links oben liegt bei (22, 6) im Bild."""
    im = neu(278, 140)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 2, 277, 139), fill=DECKEL, outline=SCHATTEN)
    for i, x in enumerate((4, 139)):
        d.rectangle((x, 0, x + 133, 135), fill=CREME, outline=BRAUN)
        d.line((x + 133 * (1 - i), 1, x + 133 * (1 - i), 134), fill=BLASS)
        d.line((x + 132 - 131 * i, 1, x + 132 - 131 * i, 134), fill=(230, 216, 194))
        for z in range(3):
            d.line((x + 8, 43 + z * 27, x + 125, 43 + z * 27), fill=(226, 210, 188))
    return im


def _heftzettel():
    """122 x 14, der zugeklebte Zettel. Die Schrift darauf schreibt das Spiel."""
    im = neu(122, 14)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 1, 120, 13), fill=(236, 206, 150), outline=(176, 132, 84))
    for x in (1, 112):  # zwei Streifen Kleber
        d.polygon([(x, 3), (x + 6, 0), (x + 9, 2), (x + 3, 5)], fill=(250, 246, 226), outline=(196, 180, 150))
    return im


def _toenchen(voll):
    im = neu(10, 12)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, 9, 10), 1, fill=GOLD[2] if voll else (240, 228, 204), outline=GOLD[0] if voll else BLASS)
    return im


def _knopf(zeichen, an):
    """Was man am Gamepad drückt, 12 x 12. Steuerkreuz als Pfeil, Knöpfe als Buchstabe."""
    im = neu(12, 12)
    d = ImageDraw.Draw(im)
    d.ellipse((0, 0, 10, 10), fill=CREME if an else (96, 88, 108), outline=SCHATTEN)
    pfeile = {
        "links": [(3, 5), (6, 2), (6, 8)],
        "oben": [(5, 3), (2, 6), (8, 6)],
        "rechts": [(7, 5), (4, 2), (4, 8)],
        "unten": [(5, 7), (2, 4), (8, 4)],
    }
    if zeichen in pfeile:
        d.polygon(pfeile[zeichen], fill=TINTE)
    else:
        schreibe(im, 4, 3, zeichen, TINTE)
    return im


# ------------------------------------------------------------ Was eine Melodie bei wem bewirkt, 24 x 20

def _tuer(d, offen):
    d.rectangle((5, 1, 19, 19), fill=(44, 34, 52) if offen else (166, 112, 74), outline=TINTE)
    if offen:
        d.polygon([(5, 1), (0, 4), (0, 19), (5, 17)], fill=(166, 112, 74), outline=TINTE)
    else:
        d.rectangle((8, 4, 16, 8), outline=(120, 78, 56))
        d.point((8, 11), fill=GOLD[2])


def _lampe(d, an):
    d.line((12, 0, 12, 4), fill=TINTE)
    if an:
        for a, b, c, e in ((3, 13, 6, 12), (21, 13, 18, 12), (6, 18, 8, 16), (18, 18, 16, 16), (12, 19, 12, 17)):
            d.line((a, b, c, e), fill=(226, 160, 60))
    d.polygon([(5, 10), (19, 10), (15, 4), (9, 4)], fill=(74, 158, 96), outline=(36, 76, 60))
    d.ellipse((9, 9, 15, 15), fill=(255, 230, 130) if an else (120, 116, 130), outline=TINTE)


def _blaetter(d, x, y, anzahl):
    farben = ((250, 246, 236), (246, 206, 210), (198, 218, 240))
    for i in range(anzahl):
        f = farben[i % 3]
        d.rectangle((x + (i % 2) * 2, y + i * 3, x + 13 + (i % 2) * 2, y + i * 3 + 2), fill=f, outline=(128, 112, 120))


def _ding(im, d, art):
    """Muffins Seite: was die Dinge tun."""
    if art in ("auf", "zu"):
        _tuer(d, art == "auf")
    elif art in ("hell", "finster"):
        _lampe(d, art == "hell")
    elif art == "leicht":  # schwebt, darunter Luft
        _blaetter(d, 4, 2, 3)
        for x in (7, 12, 17):
            d.line((x, 14, x, 17), fill=(150, 170, 220))
        d.line((3, 19, 21, 19), fill=BLASS)
    elif art == "schwer":  # sitzt satt am Boden, der bebt
        _blaetter(d, 4, 9, 3)
        d.line((2, 18, 22, 18), fill=TINTE)
        for a, b, c, e in ((0, 15, 2, 17), (23, 15, 21, 17), (1, 11, 2, 12), (22, 11, 21, 12)):
            d.line((a, b, c, e), fill=TINTE)
    elif art == "weich":  # ein Gatschpatzen mit Tropfen
        d.ellipse((2, 12, 22, 18), fill=(150, 118, 96), outline=(84, 60, 52))
        d.ellipse((7, 8, 17, 15), fill=(150, 118, 96))
        d.arc((7, 8, 17, 15), 180, 360, fill=(84, 60, 52))
        d.line((9, 11, 11, 10), fill=(196, 168, 146))
        d.ellipse((10, 2, 13, 5), fill=(150, 118, 96), outline=(84, 60, 52))
    elif art == "hart":  # ein Stein mit Kanten
        d.polygon([(4, 18), (2, 10), (8, 3), (17, 4), (22, 11), (19, 18)], fill=(156, 156, 172), outline=TINTE)
        d.polygon([(8, 4), (16, 5), (12, 9), (5, 10)], fill=(206, 206, 220))
        d.line([(12, 9), (14, 13), (19, 18)], fill=(104, 102, 124))
    elif art in ("laut", "leise"):  # eine Glocke, mit Schall oder durchgestrichen still
        d.polygon([(7, 14), (8, 7), (10, 5), (14, 5), (16, 7), (17, 14)], fill=GOLD[2], outline=GOLD[0])
        d.rectangle((5, 14, 19, 16), fill=GOLD[1], outline=GOLD[0])
        d.rectangle((11, 17, 13, 18), fill=GOLD[0])
        d.line((11, 3, 13, 3), fill=GOLD[0])
        if art == "laut":
            d.arc((0, 3, 8, 15), 120, 240, fill=TINTE)
            d.arc((16, 3, 24, 15), 300, 60, fill=TINTE)
        else:
            d.line((3, 3, 21, 18), fill=(188, 52, 56), width=2)
    elif art == "cafe":
        d.rectangle((5, 9, 16, 17), fill=CREME, outline=TINTE)
        d.arc((13, 10, 21, 15), 270, 90, fill=TINTE)
        d.rectangle((6, 10, 15, 11), fill=(120, 80, 56))
        d.line((3, 19, 19, 19), fill=TINTE)
        for x in (8, 12):
            d.line([(x, 6), (x + 1, 4), (x, 2), (x + 1, 0)], fill=BRAUN)
    elif art == "dach":
        d.rectangle((17, 3, 20, 9), fill=(150, 98, 62), outline=TINTE)
        d.polygon([(0, 14), (12, 3), (23, 14)], fill=(188, 76, 60), outline=TINTE)
        d.rectangle((4, 14, 19, 19), fill=(236, 214, 178), outline=TINTE)
    elif art == "chef":
        _krone(d, 4, 4, 2)


def _krone(d, x, y, mal):
    w, h = 8 * mal, 5 * mal
    d.polygon([(x, y + h), (x, y), (x + w // 4, y + h // 2), (x + w // 2, y - mal), (x + w * 3 // 4, y + h // 2), (x + w, y), (x + w, y + h)],
              fill=GOLD[2], outline=GOLD[0])


def _gesicht(d, y=0, augen="offen", mund="zu", ohren="auf"):
    """Ein Meerschweinchengesicht von vorn, Mitte bei x 12, Kopf von y+4 bis y+17."""
    fell, dunkel, rand = (226, 196, 150), (150, 122, 104), (96, 66, 56)
    hoch = 2 if ohren == "auf" else 7
    d.ellipse((2, y + hoch + 1, 8, y + hoch + 6), fill=dunkel, outline=rand)
    d.ellipse((16, y + hoch + 1, 22, y + hoch + 6), fill=dunkel, outline=rand)
    d.ellipse((4, y + 4, 20, y + 17), fill=fell, outline=rand)
    d.chord((4, y + 4, 20, y + 17), 180, 290, fill=misch(dunkel, fell, 0.25))
    if augen == "offen":
        for x in (8, 15):
            d.rectangle((x, y + 8, x + 1, y + 10), fill=TINTE)
            d.point((x, y + 8), fill=(255, 255, 255))
    elif augen == "zu":
        for x in (7, 14):
            d.line((x, y + 9, x + 3, y + 9), fill=TINTE)
    elif augen == "froh":
        for x in (7, 14):
            d.line([(x, y + 10), (x + 1, y + 9), (x + 2, y + 9), (x + 3, y + 10)], fill=TINTE)
    elif augen == "finster":
        for x in (8, 15):
            d.rectangle((x, y + 9, x + 1, y + 10), fill=TINTE)
        d.line((6, y + 6, 10, y + 8), fill=TINTE)
        d.line((18, y + 6, 14, y + 8), fill=TINTE)
    d.line((11, y + 12, 13, y + 12), fill=ROSA)
    if mund == "auf":
        d.ellipse((9, y + 13, 15, y + 17), fill=(96, 40, 52), outline=rand)
    elif mund == "lacht":
        d.chord((8, y + 11, 16, y + 17), 20, 160, fill=(96, 40, 52))
    elif mund == "unten":
        d.arc((9, y + 14, 15, y + 18), 200, 340, fill=rand)
    else:
        d.line([(10, y + 14), (12, y + 13), (14, y + 14)], fill=rand)


def _leut(im, d, art):
    """Brownies Seite: was die Leute tun."""
    if art == "auf":
        _gesicht(d, y=2)
        for a, b, c, e in ((5, 0, 7, 2), (12, 0, 12, 2), (19, 0, 17, 2)):
            d.line((a, b, c, e), fill=GOLD[1])
    elif art == "zu":
        _gesicht(d, y=2, augen="zu")
        schreibe(im, 19, 1, "Z", (90, 96, 160))
    elif art == "hell":
        _gesicht(d, y=1, augen="froh", mund="lacht")
        for a, b in ((1, 3), (22, 3)):
            d.line((a - 1, b, a + 1, b), fill=GOLD[1])
            d.line((a, b - 1, a, b + 1), fill=GOLD[1])
    elif art == "finster":
        _gesicht(d, y=1, augen="finster", mund="unten")
    elif art == "leicht":  # hupft
        _gesicht(d, y=-3, augen="froh")
        for x in (7, 12, 17):
            d.line((x, 16, x, 18), fill=(150, 170, 220))
        d.line((4, 19, 20, 19), fill=BLASS)
    elif art == "schwer":  # sitzt, und der Boden gibt nach
        _gesicht(d, y=1, augen="zu")
        d.line([(0, 17), (4, 17), (7, 19), (17, 19), (20, 17), (23, 17)], fill=TINTE)
    elif art == "weich":
        _gesicht(d, y=2, augen="froh", ohren="ab")
        d.polygon([(16, 3), (18, 1), (20, 3), (22, 1), (23, 3), (20, 7), (16, 3)], fill=(214, 74, 96))
    elif art == "hart":  # Pfoten verschränkt
        _gesicht(d, y=0, augen="zu", mund="unten")
        d.line((6, 16, 16, 19), fill=(96, 66, 56), width=3)
        d.line((18, 16, 8, 19), fill=(96, 66, 56), width=3)
        d.line((7, 16, 15, 18), fill=(236, 190, 180))
        d.line((17, 16, 9, 18), fill=(236, 190, 180))
    elif art == "laut":
        _gesicht(d, y=1, mund="auf")
        d.arc((-4, 6, 4, 18), 120, 240, fill=TINTE)
        d.arc((20, 6, 28, 18), 300, 60, fill=TINTE)
    elif art == "leise":  # eine Pfote vor dem Mund
        _gesicht(d, y=1)
        d.rounded_rectangle((10, 11, 13, 19), 1, fill=(236, 190, 180), outline=(96, 66, 56))
    elif art == "cafe":
        _ding(im, d, "cafe")
    elif art == "dach":
        _ding(im, d, "dach")
    elif art == "chef":
        _gesicht(d, y=3, augen="froh")
        _krone(d, 8, 2, 1)


def _wirkung(male, art):
    im = neu(24, 20)
    male(im, ImageDraw.Draw(im), art)
    return im


def _pause():
    im = neu(14, 14)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, 13, 13), 3, fill=(40, 28, 40), outline=(196, 150, 92))
    for x in (4, 8):
        d.rectangle((x, 4, x + 1, 9), fill=CREME)
    return im


def bilder(leisten):
    """Alle Rahmen der Leiste. leisten ist der gleichnamige Teil aus bilder.json."""
    rahmen = {f"stange-{t}-{a}": _stange(i, t, a) for i, t in enumerate(TOENE) for a in ("gold", "grau", "leuchtet", "schein")}
    rahmen.update({f"kasterl-{a}": _kasterl(a == "voll") for a in ("leer", "voll")})
    rahmen.update({f"heftknopf-{a}": _heftknopf(a) for a in ("zu", "offen", "glanz")})
    rahmen.update({f"ecke-{a}": _ecke(a) for a in ("lo", "ro", "lu", "ru")})
    for wer, male in (("muffin", _ding), ("brownie", _leut)):
        rahmen.update({f"wirkung-{wer}-{a}": _wirkung(male, a) for a in leisten[f"wirkung-{wer}"]})
    for name, zeichen in (("kreuz-links", "links"), ("kreuz-oben", "oben"), ("kreuz-rechts", "rechts"), ("kreuz-unten", "unten"),
                          ("knopf-x", "X"), ("knopf-y", "Y"), ("knopf-b", "B"), ("knopf-a", "A")):
        rahmen.update({f"{name}-{a}": _knopf(zeichen, a == "an") for a in ("an", "grau")})
    rahmen.update({f"toenchen-{a}": _toenchen(a == "voll") for a in ("leer", "voll")})
    rahmen["pauseknopf-da"] = _pause()
    rahmen.update({"note1": _note1(), "note2": _note2(), "heftseite": _heftseite(), "heftzettel": _heftzettel()})
    return rahmen
