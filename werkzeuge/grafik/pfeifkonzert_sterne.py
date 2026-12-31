"""Die Sterne unter dem kleinen Dach: Sie rücken zum Gugelhupf zusammen, blinken und verschwinden ins All.

Bildfolge für das Ding "sterne" (72 x 48). Wie lange jedes Bild steht, steht in pfeifkonzert/daten/bilder.json.
"""
from PIL import ImageDraw
from pfeifkonzert_mittel import neu

# gerechnet wird in den Maßen des Entwurfs; (124, 72) liegt links oben im Bild
X0, Y0 = 124, 72
MITTE = (160, 100)
RAND = [(-17, 10), (-14, 0), (-10, -9), (-4, -11), (0, -8), (4, -11), (10, -9), (14, 0), (17, 10), (9, 13), (0, 11), (-9, 13)]
AUGEN = [(-5, 1), (5, 1)]
RILLEN = [((-10, -9), (-11, 9)), ((10, -9), (11, 9)), ((0, -8), (0, -3))]
FORM = [(MITTE[0] + x, MITTE[1] + y) for x, y in RAND + AUGEN]
# woher jeder Stern kommt: zuerst die acht, die man schon sieht, dann ein paar vom Rand
HER = [(136, 106), (146, 112), (150, 92), (160, 87), (160, 100), (168, 88), (182, 104), (174, 114), (190, 110), (128, 113), (143, 98),
       (177, 97), (154, 108), (167, 109)]
FERN = (160, 80)
GOLD, NACHT = (255, 232, 160), (38, 28, 52)


def _mische(farbe, k):
    return tuple(round(n + (f - n) * max(0, min(1, k))) for f, n in zip(farbe, NACHT))


def _himmel(orte, hell, linien=0.0, augen=(1, 1)):
    """hell: je Stern 0 bis 1. Augen dürfen einzeln ausgehen."""
    im = neu(72, 48)
    d = ImageDraw.Draw(im)

    def p(o):
        return (o[0] - X0, o[1] - Y0)

    if linien:
        rand = orte[:len(RAND)]
        for a, b in zip(rand, rand[1:] + rand[:1]):
            d.line((p(a), p(b)), fill=_mische((150, 160, 220), linien))
        for a, b in RILLEN if orte == FORM else ():
            d.line([p((MITTE[0] + x, MITTE[1] + y)) for x, y in (a, b)], fill=_mische((150, 160, 220), linien * 0.4))
    for i, (ort, h) in enumerate(zip(orte, hell)):
        x, y = p(ort)
        auge = i - len(RAND)
        if auge >= 0 and not augen[auge]:
            d.line((x - 1, y, x + 1, y), fill=_mische(GOLD, 0.45 * h))
            continue
        if h <= 0.02:
            continue
        if h > 0.7 and (auge >= 0 or i % 3 == 0):
            d.point([(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], fill=_mische(GOLD, 0.55 * h))
        d.point((x, y), fill=_mische((255, 244, 200), h))
    return im


def _zwischen(a, b, k):
    k = k * k * (3 - 2 * k)
    return tuple(round(p + (q - p) * k) for p, q in zip(a, b))


def _folge():
    n = len(FORM)
    start = [1.0 if i < 8 else 0.0 for i in range(n)]
    for i in range(4):  # sie funkeln
        yield (HER, [h * (1 if (i + j) % 4 else 0.55) for j, h in enumerate(start)])
    for i in range(1, 13):  # rücken zusammen
        k = i / 12
        yield ([_zwischen(a, b, k) for a, b in zip(HER, FORM)], [max(h, k) for h in start])
    voll = [1.0] * n
    for k in (0.15, 0.3, 0.42):  # die Linien
        yield (FORM, voll, k)
    for augen in ((1, 1), (0, 0), (1, 1), (0, 0), (1, 1), (0, 1), (1, 1)):  # er blinkt
        yield (FORM, voll, 0.42, augen)
    for i in range(1, 19):  # und fort
        orte, hell = [], []
        for j, ort in enumerate(FORM):
            k = max(0.0, min(1.0, (i - (j * 5 % n) * 0.6) / 10))
            orte.append(_zwischen(ort, FERN, k * 0.85))
            hell.append(1 - k ** 1.3)
        yield (orte, hell, max(0, 0.42 - i * 0.12))
    yield (FORM, [0.0] * n)


FOLGE = list(_folge())
ANZAHL = len(FOLGE)


def sternbild(i):
    return _himmel(*FOLGE[i])
