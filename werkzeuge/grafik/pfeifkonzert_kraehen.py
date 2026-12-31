"""Die drei Nebelkrähen: grauer Leib, sonst schwarz, sie schauen nach links.

Sie sollen immer lebendig ausschauen: Die Augen sind stets offen, keine liegt, und beim Sitzen liegen die Füße flach
am Boden. Die große hat ein eigenes Gesicht (Schopf, schwerer Hakenschnabel, buschige Braue).
"""
from PIL import ImageDraw
from pfeifkonzert_mittel import Fell, TINTE, liegender_stab, neu

B, H = 64, 52
KRAEHE = ((92, 92, 108), (136, 134, 148), (168, 166, 178), (196, 194, 204))
SCHWARZ = ((22, 20, 32), (40, 38, 54), (66, 64, 86), (98, 96, 124))
SCHNABEL, SCHNABEL_RAND = (112, 108, 128), (26, 24, 36)
BEIN = (84, 74, 94)
AUGE = (252, 244, 206)
SCHNEE = ((236, 244, 255), (176, 196, 236))


class _Blatt:
    """Zeichnet in den Maßen der kleinen Krähe (50 x 40, Boden bei y 39), auf Wunsch vergrößert."""

    def __init__(self, gross):
        self.s = 1.25 if gross else 1.0
        self.ox = (B - 50 * self.s) / 2
        self.oy = H - 40 * self.s
        self.im = neu(B, H)

    def p(self, x, y):
        return (round(self.ox + x * self.s), round(self.oy + y * self.s))

    def vieleck(self, punkte, farbe, rand=None):
        ImageDraw.Draw(self.im).polygon([self.p(*a) for a in punkte], fill=farbe, outline=rand)

    def linie(self, punkte, farbe, dick=1):
        ImageDraw.Draw(self.im).line([self.p(*a) for a in punkte], fill=farbe, width=dick)

    def fell(self, eier, umriss, striche=()):
        f = Fell(B, H)
        for cx, cy, rx, ry, rampe, struppig in eier:
            x, y = self.ox + cx * self.s, self.oy + cy * self.s
            f.ei(x, y, rx * self.s, ry * self.s, rampe, struppig)
        k = f.fertig(umriss)
        d = ImageDraw.Draw(k)
        for a, b in striche:
            d.line((self.p(*a), self.p(*b)), fill=SCHWARZ[2])
        self.im.alpha_composite(k)


def _fuss(b, x, y, unten=39):
    """Stehendes Bein mit drei Zehen nach vorne."""
    b.linie([(x, y), (x - 1, unten)], BEIN)
    b.linie([(x - 5, unten), (x + 2, unten)], BEIN)


def _kopf(b, x, y, gross, miene, schnabel):
    """x, y: Mitte des Kopfs. miene: offen, streng, zornig, staunt. schnabel: zu, auf, gesenkt."""
    b.fell([(x, y, 7.2, 7, SCHWARZ, 0.1)], 0.45)
    if gross:  # der Schopf
        for dx, dy in ((0, -11), (4, -10), (7, -8)):
            b.vieleck([(x - 1, y - 6), (x + dx, y + dy), (x + 4, y - 5)], SCHWARZ[2], SCHNABEL_RAND)
    spitze = x - (17 if gross else 14)
    if schnabel == "auf":
        b.vieleck([(x - 5, y - 3), (spitze + 1, y - 2), (x - 5, y + 1)], SCHNABEL, SCHNABEL_RAND)
        b.vieleck([(x - 5, y + 3), (spitze + 3, y + 7), (x - 3, y + 5)], SCHNABEL, SCHNABEL_RAND)
    elif gross:  # schwer und mit Haken
        b.vieleck([(x - 5, y - 3), (spitze + 4, y - 1), (spitze, y + 3), (spitze + 1, y + 5), (spitze + 3, y + 3), (x - 4, y + 4)], SCHNABEL, SCHNABEL_RAND)
        b.linie([(x - 5, y + 1), (spitze + 4, y + 2)], SCHNABEL_RAND)
    else:
        tief = 3 if schnabel == "gesenkt" else 1
        b.vieleck([(x - 5, y - 2), (spitze, y + tief + 1), (x - 5, y + 3)], SCHNABEL, SCHNABEL_RAND)
    # das Auge: immer offen, hell mit dunklem Stern und Glanzpunkt
    ax, ay = b.p(x - 1.5, y - 1.5)
    d = ImageDraw.Draw(b.im)
    if miene == "streng":  # das Auge ganz offen, darüber eine schräge Braue, vorne tief
        d.ellipse((ax - 3, ay - 2, ax + 2, ay + 3), fill=AUGE, outline=SCHNABEL_RAND)
        d.rectangle((ax - 2, ay, ax - 1, ay + 1), fill=TINTE)
        d.point((ax - 2, ay), fill=(255, 255, 255))
        d.line((ax - 4, ay - 2, ax + 3, ay - 5), fill=SCHWARZ[3], width=2)
    else:
        d.ellipse((ax - 3, ay - 2, ax + 2, ay + 3), fill=AUGE, outline=SCHNABEL_RAND)
        oben = -1 if miene == "staunt" else 0
        d.rectangle((ax - 2, ay + oben, ax - 1, ay + 1 + oben), fill=TINTE)
        d.point((ax - 2, ay + oben), fill=(255, 255, 255))
        if miene == "zornig":
            d.line((ax - 4, ay - 4, ax + 3, ay - 2), fill=SCHWARZ[0], width=2)
    if gross:  # buschige Braue mit Federn nach hinten
        d.line((ax - 4, ay - 3 - (miene == "staunt"), ax + 4, ay - 4), fill=SCHWARZ[3])
        d.line((ax + 4, ay - 4, ax + 7, ay - 6), fill=SCHWARZ[3])


def _steht(b, gross, art):
    lehnt = 4 if art == "zieht" else 0
    neigt = 3 if art == "streng" else 0
    if art == "zieht":  # beide Beine nach vorne gestemmt
        b.linie([(22, 31), (14, 39)], BEIN)
        b.linie([(27, 31), (21, 39)], BEIN)
        b.linie([(10, 39), (17, 39)], BEIN)
        b.linie([(17, 39), (23, 39)], BEIN)
    elif art == "steht-an":  # tippt mit einem Fuß
        _fuss(b, 26, 31)
        b.linie([(20, 31), (15, 36)], BEIN)
        b.linie([(10, 35), (16, 36)], BEIN)
    else:
        _fuss(b, 20, 31)
        _fuss(b, 26, 31)
    b.vieleck([(33, 21), (47, 29 - lehnt), (46, 33 - lehnt), (41, 33 - lehnt), (29, 28)], SCHWARZ[1], SCHWARZ[0])
    b.fell([(23 + lehnt, 23, 12, 9.4, KRAEHE, 0.35), (13.5 + lehnt * 2, 11 + neigt, 1, 1, SCHWARZ, 0),
            (14.5 + lehnt, 17.5 + neigt // 2, 5, 5, SCHWARZ, 0)], 0.45)
    if art == "gross-g":  # der Flügel ist gelüpft, darunter das G
        stab = liegender_stab("g", 22, 10)
        x, y = b.p(19, 24)
        b.im.alpha_composite(stab, (x, y))
        oben = -6
    else:
        oben = 0
    b.fell([(28 + lehnt, 21 + oben, 10.5, 6.6, SCHWARZ, 0)], 0.4,
           [((24 + lehnt, 22 + oben), (36 + lehnt, 27 + oben)), ((27 + lehnt, 19 + oben), (38 + lehnt, 25 + oben))])
    b.vieleck([(28 + lehnt, 26 + oben), (41 + lehnt, 29 + oben), (36 + lehnt, 20 + oben)], SCHWARZ[1], SCHWARZ[0])
    miene = {"streng": "streng", "zieht": "zornig"}.get(art, "offen")
    _kopf(b, 13.5 + lehnt * 2, 11 + neigt, gross, miene, "gesenkt" if art == "streng" else "zu")


def _sitzt(b, gross, art):
    """Am Hintern im Schnee: aufrecht, die Füße flach vor sich, ein Flügel empört halb gehoben, Hauberl am Kopf."""
    takt = art == "sitzt2"
    b.vieleck([(30, 33), (49, 35), (48, 39), (29, 39)], SCHWARZ[1], SCHWARZ[0])  # Schwanz flach am Boden
    hoch = 3 if takt else 0
    b.vieleck([(30, 25), (44, 13 + hoch), (43, 18 + hoch), (47, 17 + hoch), (44, 23 + hoch), (47, 24 + hoch), (37, 31)], SCHWARZ[1], SCHWARZ[0])
    b.linie([(32, 26), (42, 17 + hoch)], SCHWARZ[2])
    b.fell([(26, 29, 10.5, 10, KRAEHE, 0.35), (21, 20, 5.6, 6, SCHWARZ, 0)], 0.45)
    b.fell([(31, 29, 5.6, 8, SCHWARZ, 0)], 0.4, [((30, 24), (33, 35)), ((34, 24), (35, 34))])
    for x, y in ((11, 36), (14, 39)):  # Beine nach vorne, die Zehen liegen am Boden
        b.linie([(22, y - 3), (x, y - 1)], BEIN, 2)
        b.linie([(x - 5, y), (x, y - 1), (x - 4, y - 2)], BEIN)
    kopf_x, kopf_y = 19 + (1 if takt else 0), 12
    _kopf(b, kopf_x, kopf_y, gross, "zornig" if not takt else "staunt", "zu" if takt else "auf")
    b.vieleck([(kopf_x - 4, kopf_y - 6), (kopf_x - 1, kopf_y - 10), (kopf_x + 3, kopf_y - 10), (kopf_x + 7, kopf_y - 5),
               (kopf_x + 5, kopf_y - 4), (kopf_x + 1, kopf_y - 6), (kopf_x - 2, kopf_y - 5)], SCHNEE[0], SCHNEE[1])
    b.linie([(kopf_x - 1, kopf_y - 9), (kopf_x + 3, kopf_y - 9)], (255, 255, 255))


def kraehe(art):
    """steht, streng, zieht, sitzt1, sitzt2, steht-an, gross-steht, gross-sitzt, gross-g. 64 x 52."""
    gross = art.startswith("gross-")
    b = _Blatt(gross)
    if art in ("sitzt1", "sitzt2", "gross-sitzt"):
        _sitzt(b, gross, "sitzt1" if gross else art)
    else:
        _steht(b, gross, {"gross-steht": "steht"}.get(art, art))
    return b.im


ALLE = ("steht", "streng", "zieht", "sitzt1", "sitzt2", "steht-an", "gross-steht", "gross-sitzt", "gross-g")
