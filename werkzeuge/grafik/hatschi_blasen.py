"""Hatschi: Seifenblasen und Schaum. Hier ausnahmsweise durchsichtig, es sind ja Blasen."""
import math
from PIL import ImageDraw
from stift import misch, neu

SCHILLER = [(255, 154, 196), (255, 206, 130), (170, 236, 176), (124, 214, 246), (178, 168, 255)]
WARNUNG = [(255, 96, 88), (255, 168, 72), (255, 120, 120), (255, 196, 96), (255, 104, 150)]


def farbton(liste, t):
    t = t % 1 * len(liste)
    i = int(t)
    return misch(liste[i], liste[(i + 1) % len(liste)], t - i)[:3]


def blase(r, phase, warnt=False):
    """Schillernder Rand, helles Glanzlicht links oben. phase: 0 bis 3."""
    g = 2 * r + 3
    im = neu(g, g)
    m = g / 2 - 0.5
    farben = WARNUNG if warnt else SCHILLER
    rx, ry = (r + 0.6, r - 0.6) if warnt and phase % 2 else (r, r)
    for y in range(g):
        for x in range(g):
            dx, dy = (x - m) / rx, (y - m) / ry
            weit = math.hypot(dx, dy) * r
            if weit > r + 0.35:
                continue
            w = math.atan2(dy, dx) / math.tau + phase / 8
            if weit > r - 0.8:
                f = misch(farbton(farben, w * 2), (70, 96, 150), 0.32 if dy > -0.2 else 0.12)[:3]
                im.putpixel((x, y), f + (255,))
            elif weit > r - 2:
                im.putpixel((x, y), farbton(farben, w * 2 + 0.25) + (150,))
            elif weit > r - 3.2:
                im.putpixel((x, y), farbton(farben, w * 2 + 0.5) + (70,))
            else:
                im.putpixel((x, y), (236, 248, 255, 38))
    d = ImageDraw.Draw(im)
    a, k = m - r * 0.52, m - r * 0.58
    d.rectangle((round(a), round(k), round(a + r * 0.22), round(k + 1)), fill=(255, 255, 255, 255))
    d.rectangle((round(a - 1), round(k + 2), round(a), round(k + 2 + r * 0.12)), fill=(255, 255, 255, 255))
    d.point((round(m + r * 0.5), round(m + r * 0.55)), fill=(255, 255, 255, 230))
    return im


def platzer(r, stufe):
    """Drei Bilder: Ring reißt auf, Fetzen, Tröpfchen."""
    g = 2 * r + 13
    im = neu(g, g)
    m = g / 2 - 0.5
    weit = r + (1, 3, 5)[stufe]
    anzahl = 10
    d = ImageDraw.Draw(im)
    for i in range(anzahl):
        w = math.tau * (i + 0.5) / anzahl
        f = farbton(SCHILLER, i / anzahl * 2)
        von, bis = ((weit - 1, weit + 2), (weit, weit + 2), (weit, weit))[stufe]
        d.line((round(m + math.cos(w) * von), round(m + math.sin(w) * von), round(m + math.cos(w) * bis), round(m + math.sin(w) * bis)), fill=f + (255,))
        if stufe == 0:
            for dw in (-0.16, 0.16):
                d.point((round(m + math.cos(w + dw) * weit), round(m + math.sin(w + dw) * weit)), fill=(255, 255, 255, 255))
    return im


def schaumball(r):
    """Ein deckender Schaumtupfen für den Vorhang zwischen den Leveln."""
    g = 2 * r
    im = neu(g, g)
    for y in range(g):
        for x in range(g):
            dx, dy = (x + 0.5 - r) / r, (y + 0.5 - r) / r
            weit = math.hypot(dx, dy)
            if weit > 1:
                continue
            licht = -dx * 0.5 - dy * 0.8
            f = (150, 184, 214) if weit > 1 - 1.4 / r else (255, 255, 255) if licht > 0.2 else (232, 243, 250) if licht > -0.35 else (204, 224, 240)
            im.putpixel((x, y), f + (255,))
    d = ImageDraw.Draw(im)
    d.arc((r * 0.45, r * 0.45, r * 1.1, r * 1.1), 180, 270, fill=farbton(SCHILLER, 0.1) + (255,))
    return im
