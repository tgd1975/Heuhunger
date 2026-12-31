"""Alle, die im Adventure neu dazukommen, und die Ausrüstung von Muffin und Brownie."""
import math
from PIL import ImageDraw
from mittel import GOLD, SPIEGEL, TINTE, Fell, dunkler, klangstab, misch, neu, rampe, rausch, umrande
import figuren
from figuren import draw

BILCH = ((104, 104, 124), (146, 146, 164), (180, 180, 194), (206, 206, 216))
BAUCH = ((206, 194, 186), (238, 230, 218), (250, 246, 236), (255, 252, 246))
ROSA = ((190, 118, 114), (226, 156, 148), (240, 182, 172), (248, 204, 192))
FILZ = ((96, 44, 52), (168, 66, 66), (206, 98, 84), (230, 140, 116))
HAUBE = ((52, 66, 124), (84, 106, 176), (120, 146, 208), (160, 184, 230))


def patschen(d, x, y, b=10):
    """Filzpatschen, Spitze links, Unterkante y."""
    d.rounded_rectangle((x, y - 4, x + b, y), 2, fill=FILZ[1], outline=FILZ[0])
    d.line((x + 2, y - 3, x + 4, y - 3), fill=FILZ[3])
    d.line((x + b - 4, y - 5, x + b, y - 5), fill=(238, 226, 206))
    d.line((x + 1, y, x + b - 1, y), fill=(70, 34, 42))


def bilch(pose="wach"):
    """Der Siebenschläfer schaut nach links. wach (hundemüde), laterne, schlaeft"""
    if pose == "schlaeft":
        f = Fell(40, 24)
        for x, y, r in ((33, 10, 5), (35, 15, 5), (31, 19, 5), (24, 20, 4.4), (17, 20.5, 3.6)):
            f.ei(x, y, r, r * 0.95, (BILCH[1], BILCH[2], BILCH[3], (226, 226, 232)), 0.9, 3)
        im = f.fertig(0.62)
        f = Fell(40, 24)
        f.ei(21, 13, 12, 9, BILCH, 0.3).ei(10, 14, 7.5, 6.6, BILCH, 0.2).ei(5, 17, 3.6, 2.8, BAUCH)
        f.ei(14, 7.5, 3, 3, BILCH).ei(14, 8, 1.6, 1.6, ROSA)
        vorne = f.fertig()
        d = ImageDraw.Draw(vorne)
        d.line((7, 14, 10, 14), fill=TINTE)
        d.point([(6, 13), (11, 13)], fill=TINTE)
        d.point((1, 17), fill=ROSA[0])
        im.alpha_composite(vorne)
        return im
    f = Fell(44, 44)
    for x, y, rx, ry in ((29, 37, 6, 4), (35, 33, 5.4, 5.4), (37.5, 26, 5, 6), (36.5, 19, 5, 6), (33.5, 14, 4, 4.4)):
        f.ei(x, y, rx, ry, (BILCH[1], BILCH[2], BILCH[3], (230, 230, 236)), 1.0, 3)
    im = f.fertig(0.62)
    f = Fell(44, 44)
    f.ei(20.5, 30.5, 8.6, 10, BILCH, 0.35).ei(17, 32, 5.2, 7.6, BAUCH, 0.2)
    f.ei(12, 11, 3.6, 3.8, BILCH).ei(25, 10.5, 3.8, 3.8, BILCH).ei(12.2, 11.4, 1.8, 2, ROSA).ei(25, 11, 2, 2, ROSA)
    f.ei(18, 17.5, 9.4, 7.8, BILCH, 0.25).ei(11.5, 20.5, 4.6, 3.6, BAUCH)
    vorne = f.fertig()
    d = ImageDraw.Draw(vorne)
    # Ringe unter den Augen bis zum Schnurrbart
    for x in (9, 17):
        d.ellipse((x - 1, 13, x + 5, 20), fill=(104, 84, 124))
        d.ellipse((x, 13, x + 4, 18), fill=(150, 128, 160))
        d.rectangle((x + 1, 14, x + 3, 17), fill=(20, 16, 26))
        d.rectangle((x, 13, x + 4, 15), fill=BILCH[1])  # das Lid hängt
        d.line((x, 15, x + 4, 15), fill=(70, 60, 86))
        d.point((x + 1, 16), fill=(255, 255, 255))
    d.rectangle((7, 19, 9, 20), fill=ROSA[1])
    d.point((7, 19), fill=ROSA[3])
    d.line((9, 23, 12, 23), fill=(130, 100, 104))
    for a, b in (((13, 21), (19, 20)), ((13, 22), (19, 23)), ((6, 21), (1, 20)), ((6, 22), (2, 24))):
        d.line((a, b), fill=(222, 220, 228))
    # Schlafhaube
    d.polygon([(12, 10), (25, 9), (24, 4), (17, 1), (13, 5)], fill=HAUBE[1], outline=HAUBE[0])
    d.polygon([(17, 1), (24, 4), (32, 6), (34, 12), (30, 9), (22, 8)], fill=HAUBE[1], outline=HAUBE[0])
    d.line((15, 5, 18, 3), fill=HAUBE[3])
    d.rectangle((11, 9, 26, 11), fill=(238, 232, 220), outline=(170, 160, 170))
    d.ellipse((32, 11, 37, 16), fill=(250, 246, 236), outline=(170, 160, 170))
    patschen(d, 9, 43, 11)
    patschen(d, 20, 43, 11)
    d.line((13, 30, 9, 33), fill=dunkler(BILCH[1], 0.5), width=3)
    d.line((13, 30, 9, 33), fill=BILCH[2])
    d.ellipse((6, 32, 9, 35), fill=ROSA[1], outline=ROSA[0])
    im.alpha_composite(vorne)
    if pose == "laterne":
        ganz = neu(54, 44)
        ganz.alpha_composite(im, (10, 0))
        ganz.alpha_composite(laterne(), (8, 32))
        return ganz
    return im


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


ASSEL = ((74, 78, 98), (112, 118, 140), (148, 154, 174), (184, 190, 206))


def assel(schild=True):
    """Kellerassel im Dienst, schaut nach links, mit grünem Augenschirm."""
    im = neu(22, 13)
    d = ImageDraw.Draw(im)
    for x in range(6, 19, 2):
        d.line((x, 9, x - 1, 12), fill=(66, 62, 82))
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
    d.line((3, 4, 0, 0), fill=(66, 62, 82))
    d.line((5, 3, 4, 0), fill=(66, 62, 82))
    d.rectangle((3, 6, 4, 7), fill=(250, 248, 240))
    d.point((3, 7), fill=TINTE)
    if schild:
        d.line((1, 5, 6, 4), fill=(74, 158, 96))
        d.line((0, 6, 3, 5), fill=(116, 200, 124))
    return im


def oberassel(stab=True):
    """Steht aufrecht, stützt sich auf das A, hat in ihrem Leben noch nichts bewilligt."""
    im = neu(38, 42)
    f = Fell(38, 42)
    f.ei(22, 27, 9.5, 14, ASSEL).ei(20, 10, 8, 7.4, ASSEL)
    k = f.fertig(0.45)
    d = ImageDraw.Draw(k)
    for y in range(19, 40, 4):  # Panzerringe
        for x in range(38):
            yy = y + round(((x - 22) / 9) ** 2 * -2)
            if k.getpixel((x, yy))[3]:
                d.point((x, yy), fill=ASSEL[0])
    im.alpha_composite(k)
    d = ImageDraw.Draw(im)
    for y in (22, 27, 32, 37):  # Ärmchen mit Ärmelschonern
        d.line((15, y, 9, y + 2), fill=(66, 62, 82), width=2)
        d.line((13, y, 11, y + 1), fill=(74, 158, 96), width=2)
        d.line((30, y, 34, y + 2), fill=(66, 62, 82), width=2)
    for a, b in (((15, 4), (9, 0)), ((23, 3), (28, 0))):
        d.line((a, b), fill=(66, 62, 82))
    for x in (12, 19):  # Brille
        d.rectangle((x, 8, x + 5, 12), fill=(230, 240, 246), outline=(60, 44, 52))
        d.rectangle((x + 1, 10, x + 2, 11), fill=TINTE)
        d.line((x, 8, x + 5, 8), fill=ASSEL[0])
    d.line((17, 10, 19, 10), fill=(60, 44, 52))
    d.line((14, 15, 20, 15), fill=(66, 52, 70))
    d.point([(13, 16), (21, 16)], fill=(66, 52, 70))
    d.polygon([(16, 18), (22, 18), (19, 21)], fill=(166, 52, 60), outline=(96, 30, 44))  # Mascherl
    if stab:
        im.alpha_composite(klangstab("A", 30), (4, 12))
        d.ellipse((5, 22, 9, 26), fill=(84, 80, 102), outline=(52, 48, 66))
    return im


KRAEHE = ((92, 92, 108), (136, 134, 148), (168, 166, 178), (196, 194, 204))
SCHWARZ = ((22, 20, 32), (40, 38, 54), (66, 64, 86), (98, 96, 124))


def kraehe(pose="steht", stab=False):
    """Nebelkrähe, schaut nach links: grauer Leib, sonst schwarz. steht, zieht (Schnabel zu)"""
    im = neu(50, 40)
    d = ImageDraw.Draw(im)
    for x in (20, 26):
        d.line((x, 31, x - 1, 39), fill=(46, 42, 56))
        d.line((x - 4, 39, x + 2, 39), fill=(46, 42, 56))
    d.polygon([(33, 21), (47, 29), (46, 33), (41, 33), (29, 28)], fill=SCHWARZ[1], outline=SCHWARZ[0])
    d.line((35, 24, 45, 31), fill=SCHWARZ[2])
    f = Fell(50, 40)
    f.ei(23, 23, 12, 9.4, KRAEHE, 0.35).ei(13.5, 11, 7.2, 7, SCHWARZ, 0.1).ei(14.5, 17.5, 5, 5, SCHWARZ)
    im.alpha_composite(f.fertig(0.45))
    f = Fell(50, 40)
    f.ei(28, 21, 10.5, 6.6, SCHWARZ)
    fluegel = f.fertig(0.4)
    e = ImageDraw.Draw(fluegel)
    e.polygon([(28, 26), (41, 29), (36, 20)], fill=SCHWARZ[1], outline=SCHWARZ[0])
    for a in ((24, 22, 36, 27), (27, 19, 38, 25)):
        e.line(a, fill=SCHWARZ[2])
    if stab:
        im.alpha_composite(klangstab("G", 25).rotate(90, expand=True), (17, 24))
    im.alpha_composite(fluegel)
    d = ImageDraw.Draw(im)
    if pose == "steht":
        d.polygon([(8, 9), (0, 13), (8, 14)], fill=SCHNABEL, outline=(26, 24, 36))
    else:
        d.polygon([(8, 8), (0, 10), (8, 12)], fill=SCHNABEL, outline=(26, 24, 36))
        d.polygon([(8, 13), (1, 15), (9, 15)], fill=SCHNABEL, outline=(26, 24, 36))
    d.ellipse((10, 7, 14, 11), fill=(250, 240, 200))
    d.rectangle((10, 9, 11, 10), fill=TINTE)
    d.line((9, 6, 14, 8), fill=SCHWARZ[0], width=2)
    return im


SCHNABEL = (92, 90, 108)


def kraehe_sitzt(blick="empoert"):
    """Auf den Hintern gefallen, die Beine von sich gestreckt, Schnee am Kopf. empoert, verdutzt, beleidigt"""
    im = neu(50, 40)
    d = ImageDraw.Draw(im)
    d.polygon([(31, 30), (48, 34), (48, 38), (30, 38)], fill=SCHWARZ[1], outline=SCHWARZ[0])  # Schwanz
    d.line((35, 34, 46, 36), fill=SCHWARZ[2])
    f = Fell(50, 40)
    f.ei(25, 27, 10, 11, KRAEHE, 0.35).ei(20, 18, 5.4, 5.4, SCHWARZ).ei(18, 11.5, 7.2, 7, SCHWARZ, 0.1)
    im.alpha_composite(f.fertig(0.45))
    f = Fell(50, 40)
    f.ei(31.5, 26, 5.6, 9.6, SCHWARZ)  # Flügel, auf den Boden gestützt
    fluegel = f.fertig(0.4)
    e = ImageDraw.Draw(fluegel)
    e.polygon([(29, 32), (36, 31), (38, 38), (33, 38)], fill=SCHWARZ[1], outline=SCHWARZ[0])
    for a in ((30, 21, 33, 34), (34, 21, 35, 33)):
        e.line(a, fill=SCHWARZ[2])
    im.alpha_composite(fluegel)
    d = ImageDraw.Draw(im)
    bein = (58, 52, 68)
    for x, y in ((8, 33), (11, 37)):  # Beine nach vorne, die Zehen schauen in die Höhe
        d.line((x, y, 20, y - 1), fill=bein)
        d.line((x, y, x - 1, y - 5), fill=bein)
        d.line((x, y - 1, x - 3, y - 4), fill=bein)
        d.line((x, y - 1, x + 2, y - 5), fill=bein)
    if blick == "empoert":  # Schnabel offen
        d.polygon([(12, 9), (3, 8), (12, 13)], fill=SCHNABEL, outline=(26, 24, 36))
        d.polygon([(12, 14), (6, 17), (14, 16)], fill=SCHNABEL, outline=(26, 24, 36))
    else:
        d.polygon([(12, 10), (4, 14), (12, 15)], fill=SCHNABEL, outline=(26, 24, 36))
    d.ellipse((13, 7, 18, 12), fill=(250, 240, 200))
    if blick == "verdutzt":  # schaut hinauf, von wo es gekommen ist
        d.rectangle((14, 8, 15, 9), fill=TINTE)
    elif blick == "empoert":
        d.rectangle((14, 9, 15, 10), fill=TINTE)
        d.line((12, 6, 18, 8), fill=SCHWARZ[0], width=2)
    else:  # Lid halb zu
        d.rectangle((13, 10, 14, 11), fill=TINTE)
        d.rectangle((13, 7, 18, 9), fill=SCHWARZ[2])
        d.line((13, 9, 18, 9), fill=SCHWARZ[0])
    schnee = ((236, 244, 255), (186, 204, 240))
    d.polygon([(14, 5), (17, 2), (21, 2), (25, 6), (23, 7), (19, 5), (16, 6)], fill=schnee[0], outline=schnee[1])
    d.line((17, 3, 21, 3), fill=(255, 255, 255))
    d.rectangle((26, 16, 29, 17), fill=schnee[0])
    return im


SPATZ = ((104, 66, 46), (156, 104, 68), (192, 138, 92), (222, 176, 126))


def spatz(lacht=False):
    """Aufgeplusterter Spatz, schaut nach links."""
    im = neu(18, 17)
    d = ImageDraw.Draw(im)
    for x in (8, 11):
        d.line((x, 14, x, 16), fill=(150, 96, 70))
    d.polygon([(13, 9), (17, 6), (17, 9), (14, 12)], fill=SPATZ[0])
    f = Fell(18, 17)
    f.ei(9.5, 9.5, 5.6, 5.2, ((168, 150, 138), (206, 190, 174), (226, 214, 200), (240, 232, 220))).ei(11, 8.5, 4.4, 4, SPATZ, 0.5).ei(6.6, 5.4, 4, 4, SPATZ)
    im.alpha_composite(f.fertig(0.5))
    d = ImageDraw.Draw(im)
    d.rectangle((4, 6, 7, 7), fill=(240, 232, 220))
    d.rectangle((4, 8, 5, 9), fill=(44, 36, 44))
    d.point((5, 5), fill=TINTE)
    if lacht:
        d.line((4, 5, 6, 5), fill=TINTE)
        d.polygon([(3, 5), (0, 4), (3, 6)], fill=(236, 176, 80))
        d.line((3, 7, 1, 8), fill=(236, 176, 80))
    else:
        d.polygon([(3, 5), (0, 6), (3, 7)], fill=(96, 78, 70))
    return im


LILA = ((78, 58, 100), (118, 90, 142), (156, 126, 176), (192, 166, 206))


def frau_masche():
    """Spinne mit Dutt, Brille und Strickzeug, schaut nach links."""
    im = neu(56, 40)
    d = ImageDraw.Draw(im)
    bein = (74, 54, 92)
    for knie, fuss in (((38, 4), (52, 14)), ((44, 10), (55, 24)), ((44, 18), (53, 33)), ((24, 4), (14, 1)), ((38, 28), (45, 38)), ((28, 30), (30, 39))):
        d.line(((30, 18), knie, fuss), fill=bein, width=2, joint="curve")
    f = Fell(56, 40)
    f.ei(34, 18, 10.5, 9.5, LILA).ei(20, 19, 7.4, 7, LILA)
    k = f.fertig(0.45)
    e = ImageDraw.Draw(k)
    for r in range(3):  # Strickmuster am Hinterleib
        for x in range(27, 43, 4):
            y = 13 + r * 4
            e.line((x, y, x + 2, y + 2), fill=(232, 196, 120) if r == 1 else (226, 142, 134))
            e.line((x + 2, y + 2, x + 4, y), fill=(232, 196, 120) if r == 1 else (226, 142, 134))
    im.alpha_composite(k)
    d = ImageDraw.Draw(im)
    d.ellipse((20, 7, 27, 14), fill=(214, 210, 222), outline=(130, 122, 146))  # Dutt
    d.pieslice((13, 11, 27, 25), 190, 340, fill=(214, 210, 222), outline=(130, 122, 146))
    d.line((21, 8, 27, 5), fill=(216, 150, 80))
    for x in (13, 19):
        d.rectangle((x, 17, x + 5, 21), fill=(236, 244, 248), outline=(60, 40, 60))
        d.rectangle((x + 1, 19, x + 2, 20), fill=TINTE)
    d.line((15, 24, 18, 24), fill=(60, 40, 60))
    # Vorderbeine mit Nadeln und einem angefangenen Patschen
    d.line(((22, 24), (15, 31), (10, 28)), fill=bein, width=2)
    d.line(((24, 25), (20, 34), (13, 31)), fill=bein, width=2)
    d.line((14, 34, 2, 23), fill=(236, 214, 170))
    d.line((3, 34, 14, 24), fill=(236, 214, 170))
    d.rounded_rectangle((2, 29, 11, 36), 2, fill=FILZ[1], outline=FILZ[0])
    for x in range(3, 11, 2):
        d.point([(x, 31), (x + 1, 33)], fill=FILZ[3])
    d.line((11, 35, 19, 39), fill=FILZ[2])
    return im


def marienkaefer():
    im = neu(11, 9)
    d = ImageDraw.Draw(im)
    d.ellipse((0, 3, 4, 7), fill=(40, 34, 46))
    d.pieslice((1, 0, 10, 13), 180, 360, fill=(208, 52, 48), outline=(104, 26, 40))
    d.line((2, 7, 9, 7), fill=(104, 26, 40))
    d.point([(4, 3), (7, 2), (6, 5), (8, 5)], fill=(40, 34, 46))
    d.point((4, 1), fill=(250, 170, 150))
    for x in (3, 6, 9):
        d.point((x, 8), fill=(40, 34, 46))
    d.point((1, 5), fill=(255, 255, 255))
    return im


def _gugelfell(u, s, x, y):
    """Marmoriert wie der Kuchen, oben mit Staubzucker."""
    if s < -0.42 and u < 0.9:
        return "wht"
    if u > 0.88:
        return "wht"
    return "bei" if math.sin(u * 17 + s * 2.4) > -0.1 else "rust"


def gugelhupf(pose="stehen"):
    alt = figuren.brownie
    figuren.brownie = _gugelfell
    try:
        return draw("brownie", pose)
    finally:
        figuren.brownie = alt


def gugelhupf_vorne():
    """Brustbild fürs Vorzimmer: marmoriert, oben angezuckert, schaut heraus."""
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


# --- Ausrüstung ---------------------------------------------------------------------

KOPF = {"stehen": (27, 5), "laufen": (27, 4), "maennchen": (13, 3), "kriechen": (30, 2), "schnuppern": (29, 9), "fressen": (27, 6)}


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


def held(wer, pose="stehen"):
    """Muffin mit Hut oder Brownie mit Helm."""
    tier = draw(wer, pose)
    im = neu(tier.width + 8, tier.height + 14)
    im.alpha_composite(tier, (4, 14))
    x, y = KOPF[pose]
    teil = magierhut() if wer == "muffin" else nusshelm()
    im.alpha_composite(teil, (4 + x - teil.width // 2, max(0, 14 + y - teil.height + 3)))
    return im
