"""Hatschi: der Oberlurch in drei Größen, mit Mascherl und Schnurrbart, wie es sich für einen Ober gehört."""
import math
from PIL import ImageDraw
from figuren import h as rausch
from stift import dunkler, neu, rand

STAUB = ((52, 44, 62), (92, 82, 104), (128, 118, 140), (168, 158, 178))
WUT = ((84, 34, 44), (140, 72, 80), (178, 108, 108), (216, 152, 142))


def form(pose, r):
    """Halbachsen je Pose. r ist der halbe Durchmesser in Ruhe."""
    return {"plustert": (r * 1.14, r * 1.1), "rollt": (r, r), "duckt": (r * 1.16, r * 0.74), "springt": (r * 0.9, r * 1.12), "landet": (r * 1.2, r * 0.7)}.get(pose, (r, r * (0.93 if pose.endswith("2") else 1)))


def oberlurch(pose, stufe, b, hoch, masse):
    im = neu(b, hoch)
    d = ImageDraw.Draw(im)
    r = masse[stufe]["hoehe"] / 2 + 1
    rx, ry = form(pose, r)
    rx = min(rx, b / 2 - 4)
    mx, my = b / 2 - 0.5, hoch - 2 - ry
    farben = WUT if stufe == 2 or pose == "plustert" else STAUB
    dreh = 0.5 if pose.endswith("2") else 0
    menge = set()
    for y in range(hoch):
        for x in range(b):
            w = math.atan2(y - my, x - mx)
            fluse = 3.2 * abs(math.sin(w * 7 + dreh + stufe)) ** 1.4 + 1.2 * math.sin(w * 13)
            if math.hypot((x - mx) / (rx + fluse), (y - my) / (ry + fluse)) <= 1:
                menge.add((x, y))
    for seite in (-1, 1):  # Füße
        if pose not in ("rollt", "springt"):
            hub = 2 if pose.endswith("2") and seite > 0 else 0
            d.ellipse((mx + seite * r * 0.45 - 5, hoch - 6 - hub, mx + seite * r * 0.45 + 5, hoch - 1 - hub), fill=(40, 36, 50))
    for x, y in menge:
        licht = -(x - mx) / rx * 3 - (y - my) / ry * 5 + (rausch(x // 2, y // 2, 7) - 0.5) * 4.6
        im.putpixel((x, y), (farben[0] if rand(menge, x, y) else farben[3 if licht > 3.8 else 2 if licht > 0.4 else 1]) + (255,))
    if pose == "benommen":
        for x, y in menge:
            p = im.getpixel((x, y))
            im.putpixel((x, y), tuple(min(255, c + 34) for c in p[:3]) + (255,))
    beute(d, mx, my, rx, ry, pose)
    gesicht(d, round(mx), round(my - ry * 0.12), pose, r / 20)
    return im


def beute(d, mx, my, rx, ry, pose):
    """Was er verschluckt hat, schaut oben noch ein Stück heraus."""
    oben = my - ry
    for dx, farbe, laub in ((-0.45, (236, 130, 50), (96, 160, 70)), (0.42, (208, 60, 60), (80, 140, 60))):
        x, y = mx + dx * rx, oben + ry * 0.14
        d.polygon([(x - 3, y + 4), (x + 3, y + 4), (x + 2, y - 3), (x - 2, y - 3)], fill=farbe, outline=dunkler(farbe, 0.6))
        for a in (-3, 0, 3):
            d.line((x, y - 3, x + a, y - 8), fill=laub)
    d.ellipse((mx + rx * 0.5, my + ry * 0.3, mx + rx * 0.5 + 6, my + ry * 0.3 + 6), fill=(110, 160, 210), outline=(60, 90, 130))  # Knopf
    d.line((mx - rx * 0.7, my + ry * 0.35, mx - rx * 0.4, my + ry * 0.5), fill=(226, 206, 160))


def gesicht(d, mx, my, pose, k):
    schwarz, weiss = (30, 24, 36), (255, 255, 255)
    g = max(3, round(5 * k))
    weit = max(5, round(8 * k))
    for seite in (-1, 1):
        x = mx + seite * weit
        d.ellipse((x - g, my - g, x + g, my + g), fill=weiss, outline=schwarz)
        if pose == "benommen":
            d.arc((x - g + 2, my - g + 2, x + g - 2, my + g - 2), 0, 280, fill=schwarz)
        elif pose.startswith("freut"):
            d.rectangle((x - g + 1, my - 1, x + g - 1, my + g - 1), fill=STAUB[2])
            d.arc((x - g + 1, my - 2, x + g - 1, my + g), 180, 360, fill=schwarz)
        else:
            d.rectangle((x - 1, my - 1, x + 1, my + 2), fill=schwarz)
            d.point((x - 1, my - 1), fill=weiss)
            hoch = 3 if g > 3 else 2
            d.line((x - g, my - g - (hoch if seite < 0 else 0), x + g, my - g - (0 if seite < 0 else hoch)), fill=schwarz, width=2 if g > 3 else 1)
    y = my + g + 2  # Schnurrbart mit gezwirbelten Enden
    s = round(9 * k)
    d.line((mx - s, y - 2, mx - s + 2, y + 1, mx, y, mx + s - 2, y + 1, mx + s, y - 2), fill=schwarz, width=2)
    if pose in ("plustert", "duckt"):
        d.ellipse((mx - 3, y + 2, mx + 3, y + 6), fill=(110, 40, 56), outline=schwarz)
    y += round(9 * k)  # Mascherl
    for seite in (-1, 1):
        d.polygon([(mx, y), (mx + seite * round(6 * k + 1), y - 3), (mx + seite * round(6 * k + 1), y + 3)], fill=(196, 48, 62), outline=(110, 22, 36))
    d.rectangle((mx - 1, y - 1, mx + 1, y + 1), fill=(236, 110, 110))
