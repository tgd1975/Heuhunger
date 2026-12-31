"""Die Sterne am Dachboden: Sie rücken zum Gugelhupf zusammen, blinken und verschwinden ins All.

Zwei Bildfolgen, dieselbe Form (52 x 30): "sterne" bei Muffin unter dem kleinen Dach, durchsichtig, und
"sterne-luke" bei Brownie in der offenen Luke, mit dem Himmel dazu. Wie lange jedes Bild steht, steht in
pfeifkonzert/daten/bilder.json.
"""
from PIL import Image, ImageDraw
from pfeifkonzert_mittel import flocke, flocken, neu, verlauf


def _zwischen(a, b, k):
    k = k * k * (3 - 2 * k)
    return tuple(round(p + (q - p) * k) for p, q in zip(a, b))


# ------------------------------------------------------------------ der Gugelhupf
# So groß wie das Fenster der Luke. Dort leuchtet der Himmel selber und hat feste Sterne und Flocken: Es
# wird erst ruhig und dunkel, dann rücken die Sterne hell zusammen.

LB, LH = 52, 30
HIMMEL, RUHE = ((30, 40, 92), (84, 104, 168)), ((12, 16, 42), (24, 30, 68))  # HIMMEL wie in der Luke
LINIE, KERN = (182, 212, 255), (255, 255, 255)
# Der Umriss: unten breit und gewellt wie aus der Form, oben flach, mit dem Ring um das Loch
L_RAND = [(4, 26), (7, 21), (7, 18), (11, 15), (11, 12), (15, 8), (18, 4), (26, 2), (34, 4), (37, 8), (41, 12), (41, 15), (45, 18),
          (45, 21), (48, 26), (41, 28), (34, 26), (26, 28), (18, 26), (11, 28)]
L_AUGEN = [(22, 19), (29, 19)]
L_RING, L_LOCH = (15, 2, 37, 13), (21, 5, 31, 9)
L_RILLEN = [[(18, 12), (14, 16), (12, 21), (11, 27)], [(34, 12), (38, 16), (40, 21), (41, 27)], [(22, 14), (19, 18), (18, 25)],
            [(30, 14), (33, 18), (34, 25)]]
L_ZUCKER = [(18, 7), (21, 11), (27, 12), (34, 9), (24, 3), (32, 11)]
L_FORM = L_RAND + L_AUGEN
# woher jeder Stern kommt: über den ganzen Himmel verstreut
L_HER = [(3, 20), (9, 5), (4, 12), (22, 2), (30, 14), (44, 3), (48, 9), (38, 20), (49, 22), (43, 27), (27, 22), (16, 16), (8, 27),
         (21, 27), (13, 3), (35, 2), (2, 3), (50, 3), (33, 24), (13, 22), (40, 9), (24, 8)]
L_FERN = (26, 9)
# was nachher wieder dasteht: ein paar gewöhnliche Sterne, klein
L_DANACH = [(7, 6, 1), (19, 21, 0), (31, 8, 0), (44, 14, 1), (38, 25, 0)]


def _luke_himmel(ruhe=1.0, feste=0.0):
    """ruhe: 0 wie die Luke, 1 dunkel. feste: wie deutlich ihre Flocken noch dastehen."""
    im = Image.blend(verlauf(LB, LH, *HIMMEL), verlauf(LB, LH, *RUHE), ruhe)
    if feste > 0:
        oben = neu(LB, LH)
        flocken(oben, (2, 2, 50, 28), 14, 5)  # dieselben Plätze wie in der Luke
        oben.putalpha(oben.getchannel("A").point(lambda a: int(a * feste)))
        im.alpha_composite(oben)
    return im


def _punkt(im, x, y, h, farbe=KERN, kreuz=False):
    if h <= 0.02:
        return
    fleck = neu(LB, LH)
    d = ImageDraw.Draw(fleck)
    if kreuz:
        d.point([(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], fill=LINIE + (int(220 * h),))
    d.point((x, y), fill=farbe + (int(255 * h),))
    im.alpha_composite(fleck)


def _bild(grund, orte, hell, linien=0.0, augen=1):
    """grund: worauf gemalt wird."""
    im = grund()
    if linien > 0:
        oben = neu(LB, LH)
        d = ImageDraw.Draw(oben)
        rand = orte[:len(L_RAND)]
        for a, b in zip(rand, rand[1:] + rand[:1]):
            d.line((a, b), fill=LINIE + (255,))
        d.ellipse(L_RING, outline=LINIE + (255,))
        d.ellipse(L_LOCH, outline=LINIE + (255,))
        for rille in L_RILLEN:
            d.line(rille, fill=LINIE + (180,))
        d.point(L_ZUCKER, fill=KERN + (235,))
        oben.putalpha(oben.getchannel("A").point(lambda a: int(a * linien)))
        im.alpha_composite(oben)
    for i, ((x, y), h) in enumerate(zip(orte, hell)):
        if i < len(L_RAND):
            _punkt(im, x, y, h, kreuz=h > 0.7 and i % 2 == 0)
        elif augen:  # zwei mal zwei, mit Glanzpunkt: Er schaut
            for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1)):
                _punkt(im, x + dx, y + dy, h, KERN if (dx, dy) == (0, 0) else LINIE)
        else:
            for dx in (-1, 0, 1):
                _punkt(im, x + dx, y + 1, h, LINIE)
    return im


def _gugelhupf(grund):
    """Sterne gehen auf, rücken zusammen, Linien, blinzeln, fort, ein Atemzug leer."""
    n = len(L_FORM)
    for h in (0.3, 0.65, 1.0):  # neue Sterne gehen auf
        yield _bild(grund, L_HER, [h] * n)
    for i in range(1, 13):  # und rücken zusammen
        yield _bild(grund, [_zwischen(a, b, i / 12) for a, b in zip(L_HER, L_FORM)], [1.0] * n)
    voll = [1.0] * n
    for k in (0.35, 0.7, 1.0):  # die Linien
        yield _bild(grund, L_FORM, voll, k)
    for augen in (0, 1, 0, 1):  # er blinkt
        yield _bild(grund, L_FORM, voll, 1.0, augen)
    for i in range(1, 17):  # und fort, immer kleiner und ferner
        orte, hell = [], []
        for j, ort in enumerate(L_FORM):
            k = max(0.0, min(1.0, (i - (j * 5 % n) * 0.4) / 10))
            orte.append(_zwischen(ort, L_FERN, k * 0.92))
            hell.append(1 - k ** 1.6)
        yield _bild(grund, orte, hell, max(0.0, 1 - i * 0.2))
    yield grund()  # einen Atemzug lang leer


def _folge_luke():
    for k in (0.0, 0.12, 0.3, 0.5, 0.7, 0.87, 1.0):  # es wird ruhig
        yield _luke_himmel(k, 1 - k)
    yield from _gugelhupf(_luke_himmel)
    for k in (0.33, 0.66, 1.0):  # der Himmel wird wieder der alte, ein paar Sterne kommen leise
        im = _luke_himmel(1 - k)
        oben = neu(LB, LH)
        d = ImageDraw.Draw(oben)
        for x, y, art in L_DANACH:
            flocke(d, x, y, art, (236, 244, 255))
        oben.putalpha(oben.getchannel("A").point(lambda a: int(a * k)))
        im.alpha_composite(oben)
        yield im


LUKE_FOLGE = list(_folge_luke())
FOLGE = list(_gugelhupf(lambda: neu(LB, LH)))
ANZAHL = len(FOLGE)


def sternbild(i):
    return FOLGE[i]
