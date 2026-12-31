"""Das Amt der Kellerasseln und der Garten mit dem stehenden Schnee."""
import math
import random
from PIL import ImageDraw
from mittel import B, CREME, GOLD, H, TINTE, beleuchte, blase, dunkler, klangstab, leiste, misch, neu, note, rausch, schreibe, setze, umrande, verlauf, ziel
from leute import assel, bilch, held, kraehe, kraehe_sitzt, oberassel, spatz
from haus import KALT, WARM, flocke, flocken
from hatschi_keller import steinmauer

LADE, LADE_HELL, LADE_TIEF = (150, 112, 82), (190, 148, 108), (98, 68, 56)
FARBEN = ((250, 246, 236), (246, 206, 210), (198, 218, 240), (250, 246, 236))


def zettel(im, kasten, anzahl, saat, frei=()):
    """Formulare in der Luft"""
    r = random.Random(saat)
    d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = kasten
    da = []
    for _ in range(anzahl * 20):
        x, y = r.randrange(x0, x1), r.randrange(y0, y1)
        if len(da) >= anzahl or any(abs(x - a) < 13 and abs(y - b) < 11 for a, b in da):
            continue
        if any(a - 12 < x < c + 3 and b - 11 < y < e + 3 for a, b, c, e in frei):
            continue
        da.append((x, y))
        f, s = r.choice(FARBEN), r.choice((-3, -2, 2, 3))
        d.polygon([(x, y), (x + 8, y + s), (x + 8, y + s + 7), (x, y + 7)], fill=f, outline=dunkler(f, 0.62))
        for k in (2, 4):
            d.line((x + 2, y + k + s // 3, x + 6, y + k + s * 2 // 3), fill=dunkler(f, 0.72))


GELB = (244, 216, 124)


def amt(lampen, umgebung=(0.36, 0.36, 0.54), beschriftet=False):
    """Der Keller mit Ladenwand und drei Schaltern, noch ohne Leute."""
    im = steinmauer((142, 142, 152), 31).convert("RGBA")
    d = ImageDraw.Draw(im)
    d.rectangle((0, 138, B, H), fill=(112, 106, 114))
    for x in range(0, B, 26):
        d.line((x, 138, x - 14, H), fill=(94, 88, 98))
    # die Wand aus hundert Laden
    x0 = 104
    d.rectangle((x0 - 4, 4, B, 136), fill=(112, 78, 60), outline=(70, 46, 44))
    for z in range(10):
        for s in range(13):
            x, y = x0 + s * 17, 8 + z * 12
            d.rectangle((x, y, x + 14, y + 9), fill=LADE, outline=LADE_TIEF)
            d.line((x + 1, y + 1, x + 13, y + 1), fill=LADE_HELL)
            d.rectangle((x + 4, y + 3, x + 10, y + 5), fill=(222, 208, 180))
            d.point((x + 7, y + 7), fill=GOLD[2])
            if beschriftet:
                d.rectangle((x + 3, y + 2, x + 11, y + 6), fill=(255, 252, 240))
                d.line((x + 4, y + 4, x + 6 + int(rausch(x, y, 2) * 4), y + 4), fill=(70, 60, 90))
    # drei Schalter
    for i, x in enumerate((112, 182, 252)):
        d.rectangle((x, 108, x + 58, 140), fill=(142, 88, 76), outline=(84, 48, 50))
        for r in range(4):
            for k in range(-1, 5):
                bx = x + k * 13 + (r % 2) * 6
                a, e = max(bx, x + 1), min(bx + 11, x + 57)
                if e > a:
                    d.rectangle((a, 113 + r * 7, e, 118 + r * 7), fill=(172, 108, 90))
        d.rectangle((x - 3, 104, x + 61, 109), fill=(176, 128, 86), outline=(84, 48, 50))
        d.line((x - 2, 105, x + 60, 105), fill=(222, 172, 118))
        d.ellipse((x + 23, 116, x + 35, 128), fill=CREME, outline=TINTE)
        schreibe(im, x + 30, 120, str(i + 1), TINTE, mitte=True)
    im = beleuchte(im, umgebung, lampen)
    d = ImageDraw.Draw(im)
    d.line((72, 0, 72, 14), fill=(40, 34, 48))
    d.polygon([(64, 22), (80, 22), (76, 14), (68, 14)], fill=(74, 158, 96), outline=(36, 76, 60))
    d.ellipse((68, 20, 76, 28), fill=(255, 244, 190), outline=(230, 180, 90))
    return im


def keller():
    gx, gy = 104 + 3 * 17, 8 + 3 * 12  # die eine Lade, die klingt
    im = amt([(72, 30, 190, (1, 0.82, 0.5), 0.95), (gx + 7, gy + 5, 26, (1, 0.8, 0.3), 1.0)])
    d = ImageDraw.Draw(im)
    # Lade F
    d.rectangle((gx - 1, gy + 2, gx + 15, gy + 13), fill=(206, 156, 104), outline=(96, 56, 40))
    d.rectangle((gx + 1, gy - 1, gx + 13, gy + 3), fill=(58, 36, 40))
    im.alpha_composite(klangstab("", 12).rotate(90, expand=True), (gx + 1, gy - 5))
    d.rectangle((gx + 4, gy + 5, gx + 10, gy + 11), fill=CREME)
    schreibe(im, gx + 6, gy + 6, "F", TINTE)
    note(im, gx + 18, gy - 2)
    note(im, gx - 6, gy - 7)
    # Asseln hinter den Schaltern
    setze(im, assel(), 134, 105)
    setze(im, assel(), 158, 105)
    setze(im, assel(), 200, 105)
    setze(im, assel(), 224, 105)
    setze(im, oberassel().crop((0, 0, 38, 36)), 296, 105)
    d = ImageDraw.Draw(im)
    b = 108
    for x in (186, 266):
        d.line((x, 66, x, 76), fill=(150, 120, 90))
    d.rectangle((172, 76, 172 + b, 87), fill=CREME, outline=TINTE)
    schreibe(im, 172 + b // 2 + 1, 80, "PARTEIENVERKEHR BIS 17:50", (150, 46, 52), mitte=True)
    zettel(im, (84, 4, 312, 74), 24, 12, ((gx - 8, gy - 12, gx + 24, gy + 14), (110, 72, 172, 92), (172, 64, 282, 90), (274, 66, 320, 104)))
    d.polygon([(12, 20), (36, 16), (38, 32), (14, 36)], fill=GELB, outline=dunkler(GELB, 0.5))  # das sehr alte in Gelb
    schreibe(im, 17, 21, "A 38", (92, 66, 48))
    d.line((18, 31, 33, 29), fill=dunkler(GELB, 0.66))
    # der Aktenberg schwebt
    for i in range(9):
        f, y = FARBEN[i % 4], 104 - i * 8
        x = 14 + (i % 3) * 3
        d.rectangle((x, y, x + 30, y + 5), fill=f, outline=dunkler(f, 0.6))
        d.line((x + 2, y + 3, x + 28, y + 3), fill=dunkler(f, 0.8))
    for x, y in ((8, 112), (52, 96), (50, 60), (6, 74)):
        note(im, x, y, (196, 226, 255), (50, 60, 110))
    setze(im, held("muffin", "maennchen"), 78, 148, schattig=26)
    blase(im, 110, 74, ["WIR HABEN ZU."], (128, 96))
    ziel(im, 11, 37, 55, 113)
    leiste(im, {0, 1, 2}, "DCED", "LEICHT", {1})
    return im


def keller_brownie():
    """Alles beschriftet, alle wach, und zum ersten Mal wird etwas bewilligt."""
    im = amt([(72, 30, 210, (1, 0.82, 0.5), 0.95), (212, 70, 90, (1, 0.86, 0.6), 0.5)], (0.46, 0.44, 0.6), True)
    d = ImageDraw.Draw(im)
    for i, x in enumerate((122, 142, 162, 262, 282, 302)):
        setze(im, assel(), x, 105, spiegeln=x < 200)
    for i, x in enumerate((112, 134, 156, 270, 292, 314)):  # die zweite Reihe steht auf den Laden
        setze(im, assel(), x, 91, spiegeln=x < 200)
    for i, x in enumerate((186, 210, 234, 258, 282, 306)):
        setze(im, assel(), x, 148 + i % 2, spiegeln=False, schattig=18)
    setze(im, oberassel(), 212, 108)
    # das Formular
    d = ImageDraw.Draw(im)
    d.polygon([(118, 18), (196, 12), (200, 48), (122, 54)], fill=GELB, outline=TINTE)
    for y in (0, 5):
        d.line((126, 24 + y, 162 - y * 3, 21 + y), fill=dunkler(GELB, 0.66))
    d.polygon([(180, 49), (190, 48), (212, 64)], fill=GELB, outline=TINTE)
    d.line((181, 48, 189, 47), fill=GELB)
    schreibe(im, 173, 18, "A 38", TINTE)
    d.line((179, 22, 191, 19), fill=(188, 52, 56))
    blatt = neu(66, 17)
    e = ImageDraw.Draw(blatt)
    e.rectangle((0, 0, 65, 16), outline=(188, 52, 56))
    e.rectangle((2, 2, 63, 14), outline=(188, 52, 56))
    schreibe(blatt, 33, 6, "BEWILLIGT", (188, 52, 56), mitte=True)
    im.alpha_composite(blatt.rotate(5, expand=True), (127, 30))
    setze(im, held("brownie", "maennchen"), 84, 148, schattig=26)
    note(im, 62, 104)
    note(im, 104, 96)
    ziel(im, 194, 66, 232, 109)
    leiste(im, {0, 1, 2, 3, 4}, "EGCF", "WEICH", {3})
    return im


# --- Garten ----------------------------------------------------------------------------

def vogelhaus(im, x, y):
    """Mitte und Standfläche des Bretts bei x/y"""
    d = ImageDraw.Draw(im)
    d.rectangle((x - 4, y + 5, x + 4, 146), fill=(128, 86, 62), outline=(74, 46, 42))
    d.line((x - 3, y + 6, x - 3, 145), fill=(172, 122, 84))
    for a in (x - 31, x + 27):
        d.rectangle((a, y - 34, a + 4, y), fill=(146, 98, 66), outline=(74, 46, 42))
    d.rectangle((x - 38, y, x + 38, y + 5), fill=(166, 114, 74), outline=(74, 46, 42))
    d.line((x - 37, y + 1, x + 37, y + 1), fill=(214, 160, 108))
    d.polygon([(x - 44, y - 32), (x, y - 56), (x + 44, y - 32)], fill=(150, 74, 62), outline=(78, 38, 44))
    d.polygon([(x - 42, y - 35), (x - 30, y - 45), (x, y - 62), (x + 30, y - 45), (x + 42, y - 35), (x + 28, y - 38), (x + 8, y - 48), (x - 6, y - 47), (x - 24, y - 38)], fill=(236, 244, 255), outline=(160, 182, 220))
    r = random.Random(4)
    for _ in range(26):
        d.point((x - 24 + r.randrange(50), y - 1), fill=r.choice(((224, 184, 110), (160, 110, 70), (246, 226, 170))))


def garten(stab=True, luke=True):
    """Abend, das Haus rechts, der Schnee steht in der Luft."""
    im = neu(B, H)
    im.alpha_composite(verlauf(B, 130, (28, 34, 82), (112, 110, 168)))
    d = ImageDraw.Draw(im)
    d.ellipse((150, 14, 168, 32), fill=(250, 244, 214))
    d.ellipse((156, 11, 173, 28), fill=(38, 44, 94))
    for i, (x, h) in enumerate(((-6, 34), (30, 44), (128, 40), (164, 30))):  # Nachbarhäuser
        f = (52, 52, 100)
        d.rectangle((x, 122 - h, x + 34, 130), fill=f)
        d.polygon([(x - 4, 122 - h), (x + 17, 106 - h), (x + 38, 122 - h)], fill=(176, 188, 228), outline=(112, 120, 178))
        d.rectangle((x + 12, 130 - h, x + 20, 138 - h), fill=(255, 214, 120))
        d.line((x + 16, 130 - h, x + 16, 138 - h), fill=f)
    im.alpha_composite(verlauf(B, 60, (196, 212, 244), (150, 172, 222)), (0, 122))
    for x in range(0, 226, 12):  # Zaun
        d.rectangle((x + 3, 108, x + 8, 128), fill=(132, 128, 170), outline=(88, 84, 134))
        d.rectangle((x + 3, 105, x + 8, 108), fill=(236, 244, 255))
    # Haus mit Dach, Rinne und Luke
    d.rectangle((250, 62, B, 150), fill=(196, 160, 138), outline=(120, 88, 92))
    d.rectangle((270, 84, 304, 116), fill=(255, 220, 128), outline=(120, 88, 92))
    d.rectangle((266, 116, 308, 120), fill=(236, 244, 255))
    d.line((287, 84, 287, 116), fill=(120, 88, 92))
    d.line((270, 100, 304, 100), fill=(120, 88, 92))
    d.polygon([(236, 62), (268, 0), (B, 0), (B, 62)], fill=(122, 62, 66), outline=(70, 36, 48))
    for r in range(6):
        for x in range(236, B, 9):
            y = 6 + r * 10
            if x > 268 - y * 0.52 + 3:
                d.arc((x, y - 4, x + 9, y + 4), 0, 180, fill=(92, 46, 56))
    d.polygon([(236, 61), (268, -1), (B, -1), (B, 6), (292, 7), (276, 10), (268, 22), (258, 36), (252, 52), (246, 61)], fill=(230, 240, 255))
    d.rectangle((232, 60, B, 65), fill=(150, 156, 176), outline=(84, 88, 116))
    d.line((233, 61, B, 61), fill=(236, 244, 255))
    if luke:
        d.rectangle((282, 20, 310, 46), fill=(44, 34, 60), outline=(70, 36, 48))
        d.rectangle((280, 46, 312, 49), fill=(236, 244, 255))
        im.alpha_composite(bilch().crop((2, 0, 40, 25)).crop((6, 0, 32, 25)), (283, 21))
        d.line((282, 20, 310, 20), fill=(70, 36, 48))
    im = beleuchte(im, (0.8, 0.8, 0.98), [(287, 100, 70, WARM, 0.5)])
    d = ImageDraw.Draw(im)
    for i, x in enumerate(range(236, 318, 7)):  # Eiszapfen
        l = 4 + int(rausch(i, 1, 3) * 7)
        if abs(x - 246) > 8:
            d.polygon([(x, 66), (x + 3, 66), (x + 1, 66 + l)], fill=(190, 220, 248), outline=(112, 150, 206))
    d.polygon([(239, 66), (253, 66), (251, 88), (246, 102), (241, 86)], fill=(176, 212, 246), outline=(96, 138, 200))
    if stab:
        im.alpha_composite(klangstab("H", 19), (243, 68))
    eis = neu(B, H)
    e = ImageDraw.Draw(eis)
    e.polygon([(240, 67), (252, 67), (250, 88), (246, 100), (242, 86)], fill=(190, 224, 255, 76))
    im.alpha_composite(eis)
    d.line((241, 68, 243, 84), fill=(240, 250, 255))
    d.line((250, 70, 249, 78), fill=(226, 242, 255))
    return im


def spuren(im, punkte):
    d = ImageDraw.Draw(im)
    for x, y in punkte:
        d.line((x, y, x + 2, y), fill=(128, 150, 206))


def garten_brownie():
    im = garten(luke=False)
    flocken(im, (4, 4, 230, 128), 70, 21)
    vogelhaus(im, 74, 106)
    setze(im, held("brownie", "fressen"), 70, 107)
    d = ImageDraw.Draw(im)
    for x, y in ((92, 98), (95, 102), (90, 94)):
        d.point((x, y), fill=(246, 226, 170))
    for x, blick in ((142, "empoert"), (184, "verdutzt"), (226, "beleidigt")):
        d.ellipse((x - 24, 138, x + 23, 148), fill=(134, 156, 210))
        setze(im, kraehe_sitzt(blick), x, 146)
    im.alpha_composite(klangstab("G", 22).rotate(74, expand=True), (252, 134))
    for i, x in enumerate((8, 24, 42)):
        setze(im, spatz(True), x, 141 + (i % 2) * 5, spiegeln=True, schattig=12)
    setze(im, spatz(True), 26, 126 - 21, spiegeln=True)
    setze(im, spatz(True), 58, 47, spiegeln=True)
    setze(im, spatz(True), 84, 46)
    schreibe(im, 14, 122, "HIHI", (255, 246, 214), umriss=(48, 50, 104), mitte=True)
    schreibe(im, 74, 28, "HIHIHI", (255, 246, 214), umriss=(48, 50, 104), mitte=True)
    ziel(im, 1, 115, 54, 147)
    leiste(im, {0, 1, 2}, "DDEC", "HELL", {0})
    return im


def grosse_flocke(im, x, y, glanz=False):
    """Hart gepfiffen, trägt ein Meerschweinchen."""
    d = ImageDraw.Draw(im)
    f, r = (244, 250, 255), (108, 142, 210)
    for farbe, dick in ((r, 3), (f, 1)):
        for w in range(0, 180, 60):  # sechs Arme, jeder mit zwei Zweigerln
            c, s = math.cos(math.radians(w)), math.sin(math.radians(w))
            d.line((x - 8 * c, y - 8 * s, x + 8 * c, y + 8 * s), fill=farbe, width=dick)
            for e in (-1, 1):
                for v in (-60, 60):
                    zc, zs = math.cos(math.radians(w + v)), math.sin(math.radians(w + v))
                    ax, ay = x + e * 5 * c, y + e * 5 * s
                    d.line((ax, ay, ax + e * 3 * zc, ay + e * 3 * zs), fill=farbe, width=dick)
    d.rectangle((x - 1, y - 1, x + 1, y + 1), fill=(255, 255, 255))
    if glanz:
        d.point([(x - 10, y - 7), (x + 10, y - 8), (x - 3, y - 11)], fill=(255, 246, 190))


def garten_muffin():
    im = garten()
    flocken(im, (4, 4, 228, 128), 62, 22)
    vogelhaus(im, 48, 112)
    setze(im, spatz(), 36, 113)
    setze(im, spatz(), 58, 113, spiegeln=True)
    for i, x in enumerate((112, 146, 180)):
        setze(im, kraehe(), x, 147 - i % 2, schattig=26)
    setze(im, spatz(), 84, 147, spiegeln=True, schattig=12)
    for i, (x, y) in enumerate(((101, 103), (120, 99), (139, 95), (158, 93), (177, 92), (196, 91))):
        grosse_flocke(im, x, y, i % 2 == 0)
    grosse_flocke(im, 215, 90, True)
    setze(im, held("muffin", "maennchen"), 213, 85)
    blase(im, 116, 44, ["DACH. DACH. DACH."], (205, 51))
    ziel(im, 202, 78, 228, 102)
    leiste(im, {0, 1, 2, 3, 4}, "GDFC", "HART", {0})
    return im
