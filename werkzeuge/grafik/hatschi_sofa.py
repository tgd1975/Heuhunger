"""Hatschi: Kulissen unterm Sofa. Riesige verlorene Dinge, Sprungfedern an der Decke, Teppichfransen am Boden."""
import math
import random
from PIL import ImageDraw
from figuren import h as rausch
from hatschi_bad import B, H
from stift import dunkler, misch, neu

METALL, METALL_TIEF = (170, 164, 186), (112, 106, 136)


def unterseite(grund, stoff, saat):
    """Oben hängt der Sofabezug durch, hinten eine dunkle Wand, unten der Teppich."""
    im = neu(B, H, grund + (255,))
    d = ImageDraw.Draw(im)
    for y in range(0, H, 3):  # grober Stoff
        for x in range((y // 3 % 2) * 2, B, 4):
            if rausch(x, y, saat) > 0.62:
                d.point((x, y), fill=misch(grund, (255, 255, 255), 0.12))
    for x in range(B):
        tief = 16 + math.sin(x * 0.04 + saat) * 4 + abs(math.sin(x * 0.0393)) * 6
        d.line((x, 0, x, tief), fill=misch(stoff, (0, 0, 0), 0.1 if x % 40 < 2 else 0))
        d.point((x, round(tief)), fill=dunkler(stoff, 0.65))
    for x in range(20, B, 40):  # Knöpfe im Polster
        d.ellipse((x - 3, 12, x + 3, 18), fill=misch(stoff, (255, 255, 255), 0.25), outline=dunkler(stoff, 0.6))
    r = random.Random(saat)
    for x in range(0, B, 3):  # Teppichfransen
        hoch = r.randint(10, 17)
        ton = [(176, 104, 112), (196, 130, 122), (150, 88, 108)][x // 3 % 3]
        d.line((x, H, x + r.randint(-2, 2), H - hoch), fill=misch(ton, grund, 0.35), width=2)
    return im


def feder(d, x, oben, unten, breit=9, farbe=METALL):
    """Sprungfeder aus schrägen Windungen"""
    windungen = max(3, (unten - oben) // 7)
    schritt = (unten - oben) / windungen
    for i in range(windungen):
        y = oben + i * schritt
        d.line((x - breit, y + schritt, x + breit, y), fill=METALL_TIEF, width=2)
        d.line((x - breit, y, x + breit, y + schritt), fill=farbe, width=2)


def muenze(d, x, y, r, farbe):
    d.ellipse((x - r, y - r, x + r, y + r), fill=farbe, outline=dunkler(farbe, 0.6))
    d.ellipse((x - r + 4, y - r + 4, x + r - 4, y + r - 4), outline=dunkler(farbe, 0.8))
    d.line((x - 2, y - r // 2, x + 1, y - r // 2, x + 1, y + r // 2), fill=dunkler(farbe, 0.7), width=2)


def knopf(d, x, y, r, farbe):
    d.ellipse((x - r, y - r, x + r, y + r), fill=farbe, outline=dunkler(farbe, 0.6))
    d.ellipse((x - r + 3, y - r + 3, x + r - 3, y + r - 3), outline=misch(farbe, (255, 255, 255), 0.35))
    for a, b in ((-3, -3), (3, -3), (-3, 3), (3, 3)):
        d.rectangle((x + a - 1, y + b - 1, x + a + 1, y + b + 1), fill=dunkler(farbe, 0.5))


def fernbedienung(im, x, y, winkel):
    fb = neu(74, 26)
    d = ImageDraw.Draw(fb)
    d.rounded_rectangle((0, 0, 73, 25), 6, fill=(84, 80, 100), outline=(48, 44, 62))
    d.ellipse((5, 8, 14, 17), fill=(214, 90, 90))
    for i in range(12):
        d.rectangle((22 + i % 6 * 8, 6 + i // 6 * 9, 26 + i % 6 * 8, 10 + i // 6 * 9), fill=(170, 166, 186))
    im.alpha_composite(fb.rotate(winkel, expand=True), (x, y))


def broesel(d, r, x, y, weit, anzahl):
    for _ in range(anzahl):
        a, b, g = x + r.randint(-weit, weit), y + r.randint(-3, 3), r.randint(1, 3)
        d.rectangle((a, b, a + g, b + g), fill=r.choice([(206, 160, 100), (184, 136, 82), (226, 188, 130)]))


def finster():
    im = unterseite((86, 78, 116), (122, 84, 128), 21)
    d = ImageDraw.Draw(im)
    for x in (52, 160, 268):
        feder(d, x, 26, 74)
    knopf(d, 60, 130, 20, (120, 110, 160))
    muenze(d, 262, 122, 24, (170, 150, 110))
    return im


def socken():
    im = unterseite((134, 114, 148), (170, 96, 116), 22)
    d = ImageDraw.Draw(im)
    for i, (x, y) in enumerate(((36, 36), (250, 42), (140, 100))):  # riesige Socken im Hintergrund
        a = misch([(196, 96, 100), (96, 130, 180), (126, 160, 120)][i], (134, 114, 148), 0.45)[:3]
        hell = misch(a, (255, 255, 255), 0.35)
        d.rounded_rectangle((x, y, x + 24, y + 58), 6, fill=a)
        d.rounded_rectangle((x, y + 40, x + 52, y + 62), 10, fill=a)
        for k in (4, 14, 24, 34):
            d.rectangle((x, y + k, x + 24, y + k + 4), fill=hell)
    knopf(d, 76, 140, 16, (190, 150, 120))
    broesel(d, random.Random(2), 230, 158, 60, 16)
    return im


def vase():
    im = unterseite((118, 120, 156), (106, 110, 164), 23)
    d = ImageDraw.Draw(im)
    ton = (214, 160, 130)
    d.ellipse((92, 78, 196, 150), fill=ton, outline=dunkler(ton, 0.6), width=2)  # liegende Vase
    d.rectangle((66, 100, 106, 128), fill=ton)
    d.ellipse((56, 92, 76, 136), fill=dunkler(ton, 0.75), outline=dunkler(ton, 0.55), width=2)
    d.arc((104, 86, 184, 142), 200, 330, fill=misch(ton, (255, 255, 255), 0.5), width=3)
    for x in range(120, 180, 12):
        d.line((x, 84, x - 5, 144), fill=misch(ton, (120, 150, 190), 0.6), width=3)
    d.ellipse((20, 150, 250, 172), fill=(130, 170, 210))  # Pfütze
    d.ellipse((34, 153, 200, 163), fill=(160, 198, 226))
    for i, (x, y, w) in enumerate(((30, 128, -30), (14, 112, 10), (40, 108, -70))):  # Blumen
        d.line((62, 120, x, y), fill=(110, 150, 100), width=3)
        for k in range(6):
            a = math.tau * k / 6
            d.ellipse((x + math.cos(a) * 6 - 4, y + math.sin(a) * 6 - 4, x + math.cos(a) * 6 + 4, y + math.sin(a) * 6 + 4), fill=[(232, 150, 170), (240, 200, 120), (190, 160, 220)][i])
        d.ellipse((x - 3, y - 3, x + 3, y + 3), fill=(250, 230, 160))
    knopf(d, 276, 60, 18, (150, 130, 170))
    return im


def broeselwelt():
    im = unterseite((150, 126, 122), (156, 112, 92), 24)
    d = ImageDraw.Draw(im)
    keks = (206, 164, 110)
    d.pieslice((196, 40, 306, 150), 30, 330, fill=keks, outline=dunkler(keks, 0.6), width=2)  # angebissener Keks
    r = random.Random(5)
    for _ in range(14):
        a, w = r.uniform(0.6, 5.6), r.uniform(8, 44)
        x, y = 251 + math.cos(a) * w, 95 + math.sin(a) * w
        d.ellipse((x - 4, y - 3, x + 4, y + 3), fill=(116, 80, 66))
    broesel(d, r, 160, 150, 130, 46)
    fernbedienung(im, 24, 84, 18)
    return im


def federkern():
    im = unterseite((112, 108, 140), (142, 122, 160), 25)
    d = ImageDraw.Draw(im)
    for i, x in enumerate(range(22, B, 46)):
        feder(d, x, 24, 100 + (i % 2) * 22, 11, misch(METALL, (112, 108, 140), 0.25)[:3])
    muenze(d, 48, 146, 18, (200, 170, 110))
    knopf(d, 288, 146, 15, (170, 120, 130))
    d.rounded_rectangle((132, 138, 190, 158), 4, fill=(120, 140, 170), outline=(80, 96, 124))  # verlorener Schlüsselanhänger
    d.ellipse((184, 140, 204, 158), outline=(190, 186, 204), width=3)
    return im


SOFA = {"finster": finster, "socken": socken, "vase": vase, "broesel": broeselwelt, "federkern": federkern}
