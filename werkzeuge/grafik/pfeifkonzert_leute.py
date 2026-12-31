"""Der Bilch, die Asseln, Frau Masche und der Gugelhupf im Rahmen."""
import math
from PIL import ImageDraw
from pfeifkonzert_mittel import GOLD, TINTE, Fell, dunkler, klangstab, neu, rampe, umrande

BILCH = ((104, 104, 124), (146, 146, 164), (180, 180, 194), (206, 206, 216))
BAUCH = ((206, 194, 186), (238, 230, 218), (250, 246, 236), (255, 252, 246))
ROSA = ((190, 118, 114), (226, 156, 148), (240, 182, 172), (248, 204, 192))
FILZ = ((96, 44, 52), (168, 66, 66), (206, 98, 84), (230, 140, 116))
HAUBE = ((52, 66, 124), (84, 106, 176), (120, 146, 208), (160, 184, 230))
SCHWANZ = (BILCH[1], BILCH[2], BILCH[3], (230, 230, 236))


def patschen(d, x, y, b=10):
    """Filzpatschen, Spitze links, Unterkante y."""
    d.rounded_rectangle((x, y - 4, x + b, y), 2, fill=FILZ[1], outline=FILZ[0])
    d.line((x + 2, y - 3, x + 4, y - 3), fill=FILZ[3])
    d.line((x + b - 4, y - 5, x + b, y - 5), fill=(238, 226, 206))
    d.line((x + 1, y, x + b - 1, y), fill=(70, 34, 42))


def laterne(an=True):
    im = neu(9, 12)
    d = ImageDraw.Draw(im)
    d.arc((2, 0, 6, 5), 180, 360, fill=(70, 56, 60))
    d.rectangle((1, 3, 7, 11), fill=(255, 216, 110) if an else (110, 104, 120), outline=(70, 56, 60))
    d.rectangle((0, 10, 8, 11), fill=(96, 74, 70))
    if an:
        d.rectangle((3, 6, 5, 9), fill=(255, 246, 206))
        d.point((4, 5), fill=(255, 246, 206))
    return im


def _haube(d, dy=0):
    d.polygon([(12, 10 + dy), (25, 9 + dy), (24, 4 + dy), (17, 1 + dy), (13, 5 + dy)], fill=HAUBE[1], outline=HAUBE[0])
    d.polygon([(17, 1 + dy), (24, 4 + dy), (32, 6 + dy), (34, 12 + dy), (30, 9 + dy), (22, 8 + dy)], fill=HAUBE[1], outline=HAUBE[0])
    d.line((15, 5 + dy, 18, 3 + dy), fill=HAUBE[3])
    d.rectangle((11, 9 + dy, 26, 11 + dy), fill=(238, 232, 220), outline=(170, 160, 170))
    d.ellipse((32, 11 + dy, 37, 16 + dy), fill=(250, 246, 236), outline=(170, 160, 170))


def _hut(d, dy=0):
    """Muffins Hut vom Dach, die Sterne sind herunten."""
    blau, tief, hell = (70, 84, 176), (36, 40, 98), (126, 146, 226)
    d.polygon([(12, 9 + dy), (25, 8 + dy), (22, 2 + dy), (25, -2 + dy), (17, 0 + dy)], fill=blau, outline=tief)
    d.line((15, 7 + dy, 18, 2 + dy), fill=hell)
    d.ellipse((9, 7 + dy, 28, 11 + dy), fill=blau, outline=tief)
    d.line((12, 8 + dy, 23, 8 + dy), fill=hell)


def _augen(d, art, dy=0, dx=0):
    """Die Augen des Bilchs. muede hängt das Lid, halb blinzelt er, zu schläft er, weit steht er stramm, froh ist Mai."""
    for x in (9 + dx, 17 + dx):
        ring = (104, 84, 124)
        if art != "froh":  # Ringe unter den Augen bis zum Schnurrbart
            d.ellipse((x - 1, 13 + dy, x + 5, 20 + dy), fill=ring)
        d.ellipse((x, 13 + dy, x + 4, 18 + dy), fill=(150, 128, 160) if art != "froh" else BILCH[2])
        if art == "zu":
            d.line([(x, 15 + dy), (x + 1, 16 + dy), (x + 3, 16 + dy), (x + 4, 15 + dy)], fill=TINTE)
        elif art == "froh":
            d.line([(x, 16 + dy), (x + 2, 14 + dy), (x + 4, 16 + dy)], fill=TINTE)
        elif art == "weit":
            d.rectangle((x + 1, 13 + dy, x + 3, 17 + dy), fill=(20, 16, 26))
            d.point((x + 1, 14 + dy), fill=(255, 255, 255))
        else:
            d.rectangle((x + 1, 14 + dy, x + 3, 17 + dy), fill=(20, 16, 26))
            lid = {"muede": 15, "halb": 16}[art] + dy
            d.rectangle((x, 13 + dy, x + 4, lid), fill=BILCH[1])  # das Lid hängt
            d.line((x, lid, x + 4, lid), fill=(70, 60, 86))
            d.point((x + 1, lid + 1), fill=(255, 255, 255))


def _bilch_sitzt(augen="muede", kopf=0, hut="haube", pfote="seite", mund="zu", bloss=False):
    """Aufrecht auf dem Hinterteil, schaut nach links, 44 x 48 (oben 4 Pixel Luft). kopf: nickt nach unten. bloss: ohne Patschen."""
    im = neu(44, 48)
    schwanz = Fell(44, 48)
    for x, y, rx, ry in ((29, 41, 6, 4), (35, 37, 5.4, 5.4), (37.5, 30, 5, 6), (36.5, 23, 5, 6), (33.5, 18, 4, 4.4)):
        schwanz.ei(x, y, rx, ry, SCHWANZ, 1.0, 3)
    im.alpha_composite(schwanz.fertig(0.62))
    f = Fell(44, 48)
    f.ei(20.5, 34.5, 8.6, 10, BILCH, 0.35).ei(17, 36, 5.2, 7.6, BAUCH, 0.2)
    im.alpha_composite(f.fertig())
    f = Fell(44, 48)
    for x, y, r in ((12, 15, 3.8), (25, 14.5, 4)):
        f.ei(x, y + kopf, r, r, BILCH).ei(x + 0.2, y + kopf + 0.4, 1.9, 2, ROSA)
    f.ei(18, 21.5 + kopf, 9.4, 7.8, BILCH, 0.25).ei(11.5, 24.5 + kopf, 4.6, 3.6, BAUCH)
    im.alpha_composite(f.fertig())
    d = ImageDraw.Draw(im)
    oben = 4 + kopf
    _augen(d, augen, oben)
    d.rectangle((7, 19 + oben, 9, 20 + oben), fill=ROSA[1])
    d.point((7, 19 + oben), fill=ROSA[3])
    if mund == "offen":
        d.ellipse((8, 21 + oben, 13, 25 + oben), fill=(120, 56, 66), outline=(70, 32, 44))
    elif mund == "froh":
        d.arc((8, 20 + oben, 14, 25 + oben), 20, 160, fill=(130, 70, 80))
    else:
        d.line((9, 23 + oben, 12, 23 + oben), fill=(130, 100, 104))
    for a, b in (((13, 21), (19, 20)), ((13, 22), (19, 23)), ((6, 21), (1, 20)), ((6, 22), (2, 24))):
        d.line(((a[0], a[1] + oben), (b[0], b[1] + oben)), fill=(222, 220, 228))
    if hut == "haube":
        _haube(d, oben)
    elif hut == "hut":
        _hut(d, oben)
    for x in (9, 20):
        if bloss:
            d.ellipse((x + 1, 44, x + 9, 47), fill=ROSA[1], outline=ROSA[0])
        else:
            patschen(d, x, 47, 11)

    def arm(punkte, hand):
        d.line(punkte, fill=dunkler(BILCH[1], 0.5), width=4, joint="curve")
        d.line(punkte, fill=BILCH[2], width=2, joint="curve")
        d.ellipse((hand[0] - 2, hand[1] - 2, hand[0] + 2, hand[1] + 2), fill=ROSA[1], outline=ROSA[0])

    if pfote == "seite":
        arm([(13, 34), (8, 38)], (7, 39))
    elif pfote == "salut":  # steht stramm, die Pfote an der Haube
        arm([(14, 33), (5, 27), (8, 17 + oben)], (9, 17 + oben))
    elif pfote == "deutet":
        arm([(14, 33), (4, 31)], (3, 30))
    elif pfote == "reicht":
        arm([(14, 34), (9, 40), (4, 39)], (4, 39))
    elif pfote == "hoch":
        arm([(14, 33), (4, 22), (4, 8)], (4, 7))
        arm([(27, 33), (40, 22), (40, 8)], (40, 7))
    elif pfote == "breit":
        arm([(14, 33), (2, 34)], (2, 34))
        arm([(27, 33), (42, 28)], (41, 28))
    return im


def _bilch_reicht():
    """Er hält Muffin den Hut hin."""
    im = _bilch_sitzt("froh", hut=None, pfote="reicht", mund="froh")
    hut = neu(44, 20)
    _hut(ImageDraw.Draw(hut), 4)
    im.alpha_composite(hut.crop((8, 0, 30, 18)), (0, 24))
    ImageDraw.Draw(im).ellipse((2, 37, 6, 41), fill=ROSA[1], outline=ROSA[0])
    return im


def _z(d, x, y, gross=True):
    k = 4 if gross else 2
    for farbe, weg in (((62, 62, 110), 1), ((214, 224, 252), 0)):
        punkte = [(x, y), (x + k, y), (x, y + k), (x + k, y + k)]
        for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1)) if weg else ((0, 0),):
            d.line([(a + dx, b + dy) for a, b in punkte], fill=farbe)


def _bilch_kugel():
    """Rund eingerollt, die Nase im Schwanz: So schläft ein Siebenschläfer, und man sieht es."""
    im = neu(44, 36)
    f = Fell(44, 36)
    f.ei(23, 22, 15, 12.5, BILCH, 0.35)  # der runde Rücken
    im.alpha_composite(f.fertig())
    f = Fell(44, 36)
    for x, y, r in ((12, 12, 3.4), (22, 11.5, 3.4)):
        f.ei(x, y, r, r, BILCH).ei(x, y + 0.4, 1.6, 1.8, ROSA)
    f.ei(16, 20, 9, 8, BILCH, 0.2).ei(11, 24, 4.6, 3.4, BAUCH)
    im.alpha_composite(f.fertig())
    f = Fell(44, 36)  # der buschige Schwanz legt sich vorne herum
    for x, y, rx, ry in ((36, 24, 5.6, 7), (33, 30, 6.5, 5), (26, 31, 6, 4.6), (19, 31.5, 5.4, 4), (12.5, 30.5, 4.4, 3.6), (7.5, 28.5, 3, 2.8)):
        f.ei(x, y, rx, ry, SCHWANZ, 0.9, 3)
    im.alpha_composite(f.fertig(0.62))
    d = ImageDraw.Draw(im)
    for x in (9, 17):  # zufriedene Bögen
        d.line([(x, 19), (x + 1, 21), (x + 3, 21), (x + 4, 19)], fill=TINTE)
    d.rectangle((7, 23, 8, 24), fill=ROSA[1])
    d.point([(14, 23), (15, 23), (22, 23), (23, 23)], fill=(238, 160, 160))  # rote Backen
    d.polygon([(13, 12), (25, 10), (24, 6), (18, 3), (14, 8)], fill=HAUBE[1], outline=HAUBE[0])
    d.polygon([(18, 3), (25, 5), (33, 8), (37, 13), (31, 11), (23, 9)], fill=HAUBE[1], outline=HAUBE[0])
    d.line((16, 7, 19, 5), fill=HAUBE[3])
    d.line((13, 11, 26, 9), fill=(238, 232, 220), width=2)
    d.ellipse((34, 12, 39, 17), fill=(250, 246, 236), outline=(170, 160, 170))
    return im


def bilch_zustaende():
    """Alle auf 56 x 56, Füße unten."""
    def auf(tier, z=(), dx=0, dy=0):
        im = neu(56, 56)
        im.alpha_composite(tier, ((56 - tier.width) // 2 + dx, 56 - tier.height + dy))
        d = ImageDraw.Draw(im)
        for x, y, gross in z:
            _z(d, x, y, gross)
        return im

    return {
        "wach": auf(_bilch_sitzt()),
        "blinzelt": auf(_bilch_sitzt("halb")),
        "faellt-zu": auf(_bilch_sitzt("zu", kopf=3)),
        "stramm": auf(_bilch_sitzt("weit", pfote="salut")),
        "schlaeft": auf(_bilch_kugel(), ((42, 22, False), (47, 12, True))),
        "schlaeft-steht": auf(_bilch_sitzt("zu", kopf=4), ((43, 14, False), (48, 4, True))),
        "deutet": auf(_bilch_sitzt(pfote="deutet", mund="offen")),
        "froh": auf(_bilch_sitzt("froh", hut="hut", mund="froh")),
        "reicht": auf(_bilch_reicht()),
        "bloss": auf(_bilch_sitzt("froh", hut="hut", mund="froh", bloss=True)),
        "turnt1": auf(_bilch_sitzt("froh", hut="hut", pfote="hoch", mund="froh", bloss=True)),
        "turnt2": auf(_bilch_sitzt("froh", hut="hut", pfote="breit", mund="offen", bloss=True)),
    }


ASSEL = ((74, 78, 98), (112, 118, 140), (148, 154, 174), (184, 190, 206))
BEIN = (66, 62, 82)
SCHIRM, SCHIRM_HELL = (74, 158, 96), (116, 200, 124)


def assel(schild=True, schritt=0, augen="offen"):
    """Kellerassel im Dienst, schaut nach links, mit grünem Augenschirm. 22 x 13."""
    im = neu(22, 13)
    d = ImageDraw.Draw(im)
    for i, x in enumerate(range(6, 19, 2)):
        vor = (1 if (i + schritt) % 2 else -1) if schritt else -1
        d.line((x, 9, x + vor, 12), fill=BEIN)
    f = Fell(22, 13)
    f.ei(11.5, 6.5, 8.6, 5, ASSEL).ei(4.8, 7, 3.6, 3.4, ASSEL)
    k = f.fertig(0.5)
    e = ImageDraw.Draw(k)
    for x in range(9, 20, 3):
        for y in range(13):
            if k.getpixel((x, y))[3]:
                e.point((x, y), fill=ASSEL[0])
    im.alpha_composite(k)
    d = ImageDraw.Draw(im)
    d.line((3, 4, 0, 0), fill=BEIN)
    d.line((5, 3, 4, 0), fill=BEIN)
    if augen == "offen":
        d.rectangle((3, 6, 4, 7), fill=(250, 248, 240))
        d.point((3, 7), fill=TINTE)
    else:
        d.line((2, 7, 5, 7), fill=TINTE)
    if schild:
        d.line((1, 5, 6, 4), fill=SCHIRM)
        d.line((0, 6, 3, 5), fill=SCHIRM_HELL)
    return im


def oberassel(art="steht"):
    """Steht aufrecht, stützt sich auf das A. steht, stempelt, weich, ohne. 40 x 46."""
    im = neu(40, 46)
    f = Fell(40, 46)
    f.ei(23, 31, 9.5, 14, ASSEL).ei(21, 14, 8, 7.4, ASSEL)
    k = f.fertig(0.45)
    d = ImageDraw.Draw(k)
    for y in range(23, 44, 4):  # Panzerringe
        for x in range(40):
            yy = y + round(((x - 23) / 9) ** 2 * -2)
            if 0 <= yy < 46 and k.getpixel((x, yy))[3]:
                d.point((x, yy), fill=ASSEL[0])
    im.alpha_composite(k)
    d = ImageDraw.Draw(im)
    for y in (26, 31, 36, 41):  # Ärmchen mit Ärmelschonern
        d.line((16, y, 10, y + 2), fill=BEIN, width=2)
        d.line((14, y, 12, y + 1), fill=SCHIRM, width=2)
        d.line((31, y, 35, y + 2), fill=BEIN, width=2)
    for a, b in (((16, 8), (10, 2)), ((24, 7), (30, 2))):
        d.line((a, b), fill=BEIN)
    if art == "weich":  # ohne Brille: kleine, runde Augen, und die Brille in der Hand
        for x in (15, 22):
            d.ellipse((x - 1, 12, x + 3, 16), fill=(250, 248, 240), outline=(60, 44, 52))
            d.point((x + 1, 14), fill=TINTE)
            d.point((x, 13), fill=(255, 255, 255))
        d.arc((15, 17, 23, 21), 20, 160, fill=(66, 52, 70))
        d.line((29, 29, 33, 33), fill=BEIN, width=2)
        for x in (32, 37):
            d.ellipse((x - 2, 31, x + 2, 35), outline=(230, 240, 246))
        d.line((33, 32, 36, 32), fill=(230, 240, 246))
    else:
        for x in (13, 20):  # Brille
            d.rectangle((x, 12, x + 5, 16), fill=(230, 240, 246), outline=(60, 44, 52))
            d.rectangle((x + 1, 14, x + 2, 15), fill=TINTE)
            d.line((x, 12, x + 5, 12), fill=ASSEL[0])
        d.line((18, 14, 20, 14), fill=(60, 44, 52))
        d.line((15, 19, 21, 19), fill=(66, 52, 70))
        d.point([(14, 20), (22, 20)], fill=(66, 52, 70))
    d.polygon([(17, 22), (23, 22), (20, 25)], fill=(166, 52, 60), outline=(96, 30, 44))  # Mascherl
    if art in ("steht", "weich"):
        im.alpha_composite(klangstab("A", 30), (4, 16))
        d.ellipse((5, 26, 9, 30), fill=(84, 80, 102), outline=(52, 48, 66))
    elif art == "stempelt":  # der Stempel saust herunter, der Stab lehnt daneben
        im.alpha_composite(klangstab("A", 30).rotate(-12, expand=True), (25, 14))
        d.line((16, 29, 6, 34), fill=BEIN, width=3)
        d.rectangle((2, 30, 8, 33), fill=(150, 98, 62), outline=(76, 44, 40))
        d.rectangle((1, 34, 10, 38), fill=(188, 52, 56), outline=(96, 30, 44))
        for x in (0, 4, 9):
            d.line((x, 42, x, 44), fill=(255, 250, 240))
    return im


LILA = ((78, 58, 100), (118, 90, 142), (156, 126, 176), (192, 166, 206))


def masche(art="strickt1"):
    """Spinne mit Dutt, Brille und Strickzeug, schaut nach links. 56 x 44 (4 oben Luft)."""
    im = neu(56, 44)
    d = ImageDraw.Draw(im)
    bein = (74, 54, 92)
    for knie, fuss in (((38, 4), (52, 14)), ((44, 10), (55, 24)), ((44, 18), (53, 33)), ((24, 4), (14, 1)), ((38, 28), (45, 38)), ((28, 30), (30, 39))):
        d.line(((30, 22), (knie[0], knie[1] + 4), (fuss[0], fuss[1] + 4)), fill=bein, width=2, joint="curve")
    f = Fell(56, 44)
    f.ei(34, 22, 10.5, 9.5, LILA).ei(20, 23, 7.4, 7, LILA)
    k = f.fertig(0.45)
    e = ImageDraw.Draw(k)
    for r in range(3):  # Strickmuster am Hinterleib
        for x in range(27, 43, 4):
            y = 17 + r * 4
            farbe = (232, 196, 120) if r == 1 else (226, 142, 134)
            e.line((x, y, x + 2, y + 2), fill=farbe)
            e.line((x + 2, y + 2, x + 4, y), fill=farbe)
    im.alpha_composite(k)
    d = ImageDraw.Draw(im)
    d.ellipse((20, 11, 27, 18), fill=(214, 210, 222), outline=(130, 122, 146))  # Dutt
    d.pieslice((13, 15, 27, 29), 190, 340, fill=(214, 210, 222), outline=(130, 122, 146))
    d.line((21, 12, 27, 9), fill=(216, 150, 80))
    for x in (13, 19):  # Brille
        d.rectangle((x, 21, x + 5, 25), fill=(236, 244, 248), outline=(60, 40, 60))
        if art == "schaut":  # schaut über die Brille
            d.rectangle((x + 1, 19, x + 2, 20), fill=TINTE)
        else:
            d.rectangle((x + 1, 23, x + 2, 24), fill=TINTE)
    d.line((15, 28, 18, 28), fill=(60, 40, 60))
    wolle = FILZ[2]
    if art == "zupft":  # ein Bein greift weit hinüber zum Faden
        d.line(((22, 28), (12, 30), (2, 22)), fill=bein, width=2)
        d.line(((24, 29), (18, 38), (10, 34)), fill=bein, width=2)
        d.ellipse((0, 19, 4, 23), fill=bein)
        d.rounded_rectangle((8, 32, 17, 39), 2, fill=FILZ[1], outline=FILZ[0])
    else:  # Vorderbeine mit Nadeln und einem angefangenen Patschen
        heb = 0 if art in ("strickt1", "schaut") else 2
        d.line(((22, 28), (15, 35 - heb), (10, 32 - heb)), fill=bein, width=2)
        d.line(((24, 29), (20, 38), (13, 35 + heb)), fill=bein, width=2)
        d.line((14, 38 - heb, 2, 27 - heb), fill=(236, 214, 170))
        d.line((3, 38 - heb, 14, 28 + heb), fill=(236, 214, 170))
        d.rounded_rectangle((2, 33, 11, 40), 2, fill=FILZ[1], outline=FILZ[0])
        for x in range(3, 11, 2):
            d.point([(x, 35 + heb // 2), (x + 1, 37)], fill=FILZ[3])
    d.line((11, 39, 19, 43), fill=wolle)
    return im


def _gugelhupf_vorne():
    """Brustbild: marmoriert wie der Kuchen, oben angezuckert, schaut heraus."""
    im = neu(30, 25)
    kuchen, dunkel, zucker = (226, 182, 126), (164, 98, 58), (252, 248, 240)
    f = Fell(30, 25)
    f.ei(15, 23, 13, 9, rampe(kuchen)).ei(6.5, 6, 4, 3.4, rampe((214, 150, 130))).ei(23.5, 6, 4, 3.4, rampe((214, 150, 130)))
    f.ei(15, 11.5, 10.4, 9.6, rampe(kuchen))
    k = f.im
    for y in range(k.height):  # Marmor und Staubzucker
        for x in range(k.width):
            if not k.getpixel((x, y))[3] or (y < 9 and not 5 < x < 24):
                continue
            welle = math.sin(x * 0.75 + math.sin(y * 0.5) * 1.6)
            if y < 6 + 1.4 * math.sin(x * 1.1) and 6 < x < 23:
                k.putpixel((x, y), zucker + (255,))
            elif welle > 0.45:
                k.putpixel((x, y), dunkel + (255,))
    im.alpha_composite(umrande(k, 0.5))
    d = ImageDraw.Draw(im)
    d.ellipse((10, 12, 20, 20), fill=zucker, outline=(206, 190, 182))
    for x in (8, 20):
        d.rectangle((x, 9, x + 2, 11), fill=TINTE)
        d.point((x, 9), fill=(255, 255, 255))
    d.rectangle((14, 13, 16, 14), fill=(220, 130, 124))
    d.line((15, 15, 15, 16), fill=(150, 110, 110))
    d.line((13, 17, 17, 17), fill=(150, 110, 110))
    return im


def ahnenbild(im, x, y):
    """Das Bild vom Gugelhupf im ovalen Rahmen, x/y ist die Mitte."""
    d = ImageDraw.Draw(im)
    d.ellipse((x - 17, y - 14, x + 17, y + 14), fill=GOLD[1], outline=GOLD[0])
    d.arc((x - 16, y - 13, x + 16, y + 13), 170, 290, fill=GOLD[3])
    d.ellipse((x - 14, y - 11, x + 14, y + 11), fill=(76, 58, 72), outline=GOLD[0])
    d.ellipse((x - 11, y - 9, x + 8, y + 6), fill=(98, 76, 88))
    kopf = _gugelhupf_vorne()
    for ky in range(kopf.height):  # auf das Oval zuschneiden
        for kx in range(kopf.width):
            if ((kx - 15) / 14) ** 2 + ((ky - 11) / 11) ** 2 > 1:
                kopf.putpixel((kx, ky), (0, 0, 0, 0))
    im.alpha_composite(kopf, (x - 15, y - 11))
