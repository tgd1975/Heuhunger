"""Hatschi: Kulissen im Keller und das Schlussbild."""
import math
import random
from PIL import ImageDraw
from figuren import h as rausch
from hatschi_bad import B, H, handtuch
from hatschi_blasen import blase
from hatschi_figuren import roboter
from hatschi_sofa import METALL, METALL_TIEF
from hatschi_socken import RINGEL
from stift import dunkler, misch, neu


def steinmauer(grund, saat):
    im = neu(B, H, dunkler(grund, 0.86))
    d = ImageDraw.Draw(im)
    for zeile, y in enumerate(range(0, H, 14)):
        x = -(zeile % 2) * 12
        while x < B:
            breit = 18 + int(rausch(x, y, saat) * 14)
            ton = misch(grund, (255, 255, 255), rausch(x, y, saat + 1) * 0.16) if rausch(x, y, saat + 2) > 0.4 else dunkler(grund, 0.94)
            d.rounded_rectangle((x, y, x + breit - 2, y + 12), 3, fill=ton)
            d.line((x + 2, y + 1, x + breit - 5, y + 1), fill=misch(grund, (255, 255, 255), 0.3))
            x += breit
    d.rectangle((0, 160, B, H), fill=dunkler(grund, 0.8))
    return im


def einmachglas(d, x, y, inhalt, b=13, h=18):
    """Glas mit Unterkante y"""
    d.rounded_rectangle((x, y - h, x + b, y), 2, fill=(206, 226, 226), outline=(130, 150, 156))
    d.rectangle((x + 2, y - h + 6, x + b - 2, y - 2), fill=inhalt)
    for i in range(3):
        d.ellipse((x + 3 + i * 3, y - 10 + i % 2 * 4, x + 6 + i * 3, y - 7 + i % 2 * 4), fill=misch(inhalt, (255, 255, 255), 0.3))
    d.rectangle((x + 1, y - h - 3, x + b - 1, y - h), fill=(196, 120, 100), outline=(130, 76, 66))
    d.line((x + 2, y - h + 3, x + 2, y - 4), fill=(255, 255, 255))


def regal(d, x, y, b, saat):
    r = random.Random(saat)
    d.rectangle((x, y, x + b, y + 3), fill=(150, 116, 88), outline=(100, 74, 56))
    for a in (x + 6, x + b - 8):
        d.line((a, y + 4, a, y + 9), fill=(100, 74, 56), width=2)
    for i in range((b - 6) // 17):
        einmachglas(d, x + 5 + i * 17, y - 1, r.choice([(206, 90, 80), (226, 160, 70), (120, 160, 90), (150, 90, 140), (230, 200, 110)]), h=r.choice((16, 18, 21)))


def stiege():
    im = steinmauer((152, 164, 160), 31)
    d = ImageDraw.Draw(im)
    for i in range(9):  # Stiege nach oben ins Licht
        x, y = 96 + i * 14, 168 - i * 16
        d.rectangle((x, y, x + 30, 172), fill=(126, 132, 130))
        d.rectangle((x, y, x + 30, y + 3), fill=(180, 188, 182))
    d.polygon([(208, 14), (256, 14), (256, 44), (208, 44)], fill=(250, 236, 186))
    d.rectangle((206, 12, 258, 46), outline=(110, 84, 66), width=3)
    regal(d, 14, 62, 74, 1)
    regal(d, 14, 104, 60, 2)
    d.rectangle((272, 116, 300, 170), fill=(170, 124, 84), outline=(110, 76, 50))  # Fass
    for y in (122, 142, 162):
        d.line((272, y, 300, y), fill=(120, 120, 130), width=2)
    return im


def waescheleine():
    im = steinmauer((160, 158, 172), 32)
    d = ImageDraw.Draw(im)
    d.arc((-20, -30, 340, 40), 10, 170, fill=(226, 220, 206), width=2)
    for i, (x, f) in enumerate(((26, (232, 180, 170)), (92, (170, 200, 220)), (196, (236, 214, 150)), (258, (180, 210, 180)))):
        handtuch(d, x, 34 + (4 if i in (1, 2) else 0), f, 36, 46)
    for x, nr in ((68, 0), (146, 1), (166, 3), (240, 2)):  # Socken dazwischen
        a, b = (misch(c, (160, 158, 172), 0.35)[:3] for c in RINGEL[nr])
        d.rectangle((x, 38, x + 8, 60), fill=a)
        d.ellipse((x, 54, x + 16, 64), fill=a)
        for y in (42, 50):
            d.rectangle((x, y, x + 8, y + 3), fill=b)
    d.rounded_rectangle((128, 140, 190, 172), 4, fill=(206, 160, 110), outline=(140, 100, 66))  # Wäschekorb
    for x in range(132, 190, 6):
        d.line((x, 144, x, 170), fill=(170, 124, 80))
    d.ellipse((132, 128, 186, 150), fill=(236, 236, 240), outline=(190, 190, 204))
    return im


def waschmaschine():
    im = steinmauer((150, 160, 172), 33)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((76, 10, 244, 172), 8, fill=(232, 236, 242), outline=(150, 158, 174), width=3)
    d.rectangle((84, 18, 236, 40), fill=(206, 214, 226), outline=(160, 168, 184))
    d.rectangle((92, 23, 132, 35), fill=(120, 150, 160))
    for x in (186, 206, 226):
        d.ellipse((x - 6, 23, x + 6, 35), fill=(244, 246, 250), outline=(140, 148, 164))
    d.ellipse((102, 46, 218, 162), fill=(180, 190, 206), outline=(130, 140, 158), width=3)
    d.ellipse((112, 56, 208, 152), fill=(150, 184, 206), outline=(120, 132, 150), width=2)
    d.arc((118, 62, 202, 146), 200, 260, fill=(226, 240, 248), width=4)
    d.rounded_rectangle((16, 118, 52, 172), 3, fill=(236, 130, 120), outline=(160, 76, 70))  # Waschpulver
    d.ellipse((22, 132, 46, 156), fill=(255, 240, 220))
    regal(d, 256, 80, 58, 4)
    return im


def saugroboterheim():
    im = steinmauer((148, 156, 178), 34)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((104, 108, 216, 170), 8, fill=(110, 114, 136), outline=(70, 74, 96), width=3)  # Ladestation als Häuschen
    d.polygon([(94, 110), (160, 70), (226, 110)], fill=(196, 110, 100), outline=(130, 66, 62))
    d.rounded_rectangle((132, 128, 188, 170), 14, fill=(66, 66, 88))
    d.rectangle((148, 92, 172, 102), fill=(250, 236, 200), outline=(130, 66, 62))
    d.line((154, 94, 150, 97, 156, 97, 152, 101), fill=(240, 180, 60))
    for x, f in ((114, (120, 220, 140)), (206, (240, 90, 80))):
        d.ellipse((x - 3, 116, x + 3, 122), fill=f)
    bild = roboter(0, 28, 22)
    d.rectangle((30, 44, 72, 76), fill=(206, 160, 100), outline=(130, 90, 50))  # Familienfoto
    d.rectangle((33, 47, 69, 73), fill=(214, 222, 236))
    im.alpha_composite(bild, (37, 49))
    d.rectangle((250, 44, 292, 76), fill=(206, 160, 100), outline=(130, 90, 50))
    d.rectangle((253, 47, 289, 73), fill=(236, 222, 214))
    im.alpha_composite(bild.resize((14, 11), 0), (256, 60))
    im.alpha_composite(bild.resize((14, 11), 0), (272, 60))
    for i in range(6):  # Kabel
        d.arc((216 + i * 12, 158, 232 + i * 12, 172), 0 if i % 2 else 180, 180 if i % 2 else 360, fill=(80, 84, 104), width=2)
    return im


def oberlurchhoehle():
    """Hinterm Heizkessel: Rohre, Glut und Berge von Staub."""
    im = steinmauer((140, 132, 148), 35)
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((106, 20, 214, 172), 12, fill=(132, 104, 96), outline=(86, 62, 60), width=3)  # Kessel
    d.rounded_rectangle((128, 98, 192, 146), 6, fill=(74, 48, 50), outline=(60, 38, 40), width=2)
    for i in range(9):
        x = 134 + i * 6
        hoch = 12 + int(rausch(i, 1, 3) * 20)
        d.polygon([(x - 4, 142), (x, 142 - hoch), (x + 4, 142)], fill=(240, 150, 70) if i % 2 else (250, 200, 100))
    for x in range(132, 192, 10):
        d.line((x, 98, x, 146), fill=(60, 38, 40), width=2)
    d.ellipse((144, 40, 176, 72), fill=(236, 236, 226), outline=(86, 62, 60), width=2)
    d.line((160, 56, 170, 46), fill=(200, 60, 60), width=2)
    for y0, x1 in ((36, 0), (60, 0)):
        d.rectangle((x1, y0, 106, y0 + 9), fill=METALL, outline=METALL_TIEF)
        d.rectangle((214, y0 + 8, B, y0 + 17), fill=METALL, outline=METALL_TIEF)
    r = random.Random(8)
    for _ in range(150):  # Staubwolken in den Ecken
        seite = r.random() < 0.5
        x = r.triangular(0, 110, 4) if seite else B - r.triangular(0, 110, 4)
        nah = 1 - (x if seite else B - x) / 110
        y, g = 176 - r.random() * 62 * nah, r.randint(4, 10)
        d.ellipse((x - g, y - g, x + g, y + g), fill=misch((150, 140, 160), (196, 188, 202), r.random()))
    return im


def abspann():
    """Alles sauber: Sonnenaufgang im Badezimmerfenster, Gemüse und ein frisch gewischter Boden."""
    im = neu(B, H, (252, 220, 196, 255))
    d = ImageDraw.Draw(im)
    for y in range(0, 132):
        d.line((0, y, B, y), fill=misch((158, 196, 232), (255, 222, 190), y / 132))
    d.ellipse((126, 74, 194, 142), fill=(255, 244, 200))
    for x, y, r in ((40, 40, 13), (56, 44, 17), (76, 42, 12), (236, 30, 12), (252, 34, 16), (270, 32, 11)):
        d.ellipse((x - r, y - r // 2, x + r, y + r // 2), fill=(255, 250, 246))
    d.rectangle((0, 130, B, H), fill=(120, 170, 190))
    for x in range(-60, B, 26):
        d.line((x, H, x + 60, 130), fill=(100, 148, 170))
    for y in (130, 142, 160):
        d.line((0, y, B, y), fill=(100, 148, 170))
    for x, w in ((60, 18), (190, 26), (270, 14)):  # Glanz am Boden
        d.line((x, 150, x + w, 150), fill=(210, 236, 244))
        d.line((x + 6, 153, x + w + 8, 153), fill=(170, 210, 226))
    for x, y, r in ((24, 90, 9), (298, 84, 11), (286, 118, 6), (44, 116, 5)):
        im.alpha_composite(blase(r, x % 4), (x - r, y - r))
    return im


KELLER = {"kellerstiege": stiege, "waescheleine": waescheleine, "waschmaschine": waschmaschine, "saugroboter": saugroboterheim, "oberlurch": oberlurchhoehle}


def trommel(nr, g):
    """Wäsche in der Trommel, vier Bilder für eine Vierteldrehung."""
    im = neu(g, g)
    d = ImageDraw.Draw(im)
    m = g / 2
    farben = [(226, 120, 120), (120, 160, 216), (240, 206, 110), (140, 190, 140), (190, 150, 210), (244, 244, 248)]
    for i, f in enumerate(farben):
        w = math.tau * (i / len(farben) + nr / 4 / len(farben))
        x, y = m + math.cos(w) * g * 0.27, m + math.sin(w) * g * 0.27
        d.ellipse((x - 12, y - 9, x + 12, y + 9), fill=misch(f, (150, 184, 206), 0.35), outline=misch(dunkler(f, 0.7), (150, 184, 206), 0.35))
    for i in range(3):
        w = math.tau * (i / 3 + nr / 12)
        d.line((m, m, m + math.cos(w) * g * 0.46, m + math.sin(w) * g * 0.46), fill=(120, 146, 168), width=2)
    d.ellipse((m - 5, m - 5, m + 5, m + 5), fill=(200, 210, 222), outline=(120, 132, 150))
    return im
