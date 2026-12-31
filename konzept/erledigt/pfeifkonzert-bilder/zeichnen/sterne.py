"""Das Sternbild unter Muffins kleinem Dach, als bewegtes Bild."""
from PIL import Image, ImageDraw
from dachboden import dach_im_dach

MITTE = (160, 100)
RAND = [(-17, 10), (-14, 0), (-10, -9), (-4, -11), (0, -8), (4, -11), (10, -9), (14, 0), (17, 10), (9, 13), (0, 11), (-9, 13)]
AUGEN = [(-5, 1), (5, 1)]
RILLEN = [((-10, -9), (-11, 9)), ((10, -9), (11, 9)), ((0, -8), (0, -3))]
FORM = [(MITTE[0] + x, MITTE[1] + y) for x, y in RAND + AUGEN]
# Woher jeder Stern kommt: zuerst die acht, die man schon sieht, dann ein paar vom Rand
HER = [(136, 106), (146, 112), (150, 92), (160, 87), (160, 100), (168, 88), (182, 104), (174, 114), (190, 110), (128, 113), (143, 98), (177, 97), (154, 108), (167, 109)]
FERN = (160, 80)
GOLD, NACHT = (255, 232, 160), (38, 28, 52)


def mische(farbe, k):
    return tuple(round(n + (f - n) * max(0, min(1, k))) for f, n in zip(farbe, NACHT))


def himmel(orte, hell, linien=0.0, augen=(1, 1)):
    """hell: je Stern 0 bis 1. Augen dürfen einzeln ausgehen."""
    def male(im):
        d = ImageDraw.Draw(im)
        if linien:
            rand = orte[:len(RAND)]
            for a, b in zip(rand, rand[1:] + rand[:1]):
                d.line((*a, *b), fill=mische((150, 160, 220), linien))
            for a, b in RILLEN if orte == FORM else ():
                d.line([(MITTE[0] + x, MITTE[1] + y) for x, y in (a, b)], fill=mische((150, 160, 220), linien * 0.4))
        for i, ((x, y), h) in enumerate(zip(orte, hell)):
            auge = i - len(RAND)
            if auge >= 0 and not augen[auge]:
                d.line((x - 1, y, x + 1, y), fill=mische(GOLD, 0.45 * h))
                continue
            if h <= 0.02:
                continue
            if h > 0.7 and (auge >= 0 or i % 3 == 0):
                d.point([(x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], fill=mische(GOLD, 0.55 * h))
            d.point((x, y), fill=mische((255, 244, 200), h))
    return male


def zwischen(a, b, k):
    k = k * k * (3 - 2 * k)
    return tuple(round(p + (q - p) * k) for p, q in zip(a, b))


def bilder():
    n = len(FORM)
    start = [1.0 if i < 8 else 0.0 for i in range(n)]
    for i in range(4):
        yield himmel(HER, [h * (1 if (i + j) % 4 else 0.55) for j, h in enumerate(start)]), 280
    for i in range(1, 13):
        k = i / 12
        yield himmel([zwischen(a, b, k) for a, b in zip(HER, FORM)], [max(h, k) for h in start]), 110
    voll = [1.0] * n
    for k in (0.15, 0.3, 0.42):
        yield himmel(FORM, voll, k), 160
    for augen, dauer in (((1, 1), 900), ((0, 0), 170), ((1, 1), 420), ((0, 0), 170), ((1, 1), 1000), ((0, 1), 380), ((1, 1), 700)):
        yield himmel(FORM, voll, 0.42, augen), dauer
    for i in range(1, 19):
        orte, hell = [], []
        for j, ort in enumerate(FORM):
            k = max(0.0, min(1.0, (i - (j * 5 % n) * 0.6) / 10))
            orte.append(zwischen(ort, FERN, k * 0.85))
            hell.append(1 - k ** 1.3)
        yield himmel(orte, hell, max(0, 0.42 - i * 0.12)), 110
    yield himmel(FORM, [0.0] * n, 0, (1, 1)), 2200


def speichere(ziel):
    fertig, dauer = [], []
    for male, ms in bilder():
        im = dach_im_dach(male, "").convert("RGB")
        fertig.append(im)
        dauer.append(ms)
    palette = fertig[20].quantize(255, dither=Image.Dither.NONE)
    klein = [b.quantize(palette=palette, dither=Image.Dither.NONE).resize((b.width * 3, b.height * 3), 0) for b in fertig]
    klein[0].save(ziel, save_all=True, append_images=klein[1:], duration=dauer, loop=0, optimize=False, disposal=1)
