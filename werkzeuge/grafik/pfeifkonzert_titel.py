"""pfeifkonzert-titel.png, 320 x 180: die beiden groß, dazwischen die Uhr und die acht Klangstäbe.

Unten bleibt ein Streifen ab y 151 leer: Was dort steht, schreibt das Spiel.
"""
import math
from PIL import ImageDraw
from pfeifkonzert_garten import spatz_bild
from pfeifkonzert_gross import gross, hut_gross, nuss_gross
from pfeifkonzert_kraehen import kraehe
from pfeifkonzert_leute import assel
from pfeifkonzert_mittel import (B, GOLD, SPIEGEL, TINTE, breite, flocken, klangstab, neu, note, schatten, schreibe,
                                 setze, verlauf)

H = 180


def _schrift(im, y, text, mal):
    """Holzbuchstaben mit Licht oben und Schatten unten, mittig."""
    x = B // 2 - breite(text, mal) // 2
    for a, f in ((3, (28, 20, 44)), (0, (60, 34, 40))):
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                schreibe(im, x + dx + a // 3, y + dy + a, text, f, mal)
    schreibe(im, x, y, text, GOLD[2], mal)
    blatt = neu(*im.size)
    schreibe(blatt, x, y, text, (255, 255, 255), mal)
    px, ip = blatt.load(), im.load()
    for j in range(y, y + 5 * mal):
        for i in range(x, min(B, x + breite(text, mal))):
            if px[i, j][3]:
                if not px[i, j - 1][3]:
                    ip[i, j] = GOLD[3] + (255,)
                elif j >= y + 3 * mal and (i + j) % 2 or j >= y + 4 * mal:
                    ip[i, j] = (226, 164, 62, 255)
                if not px[i, j + 1][3]:
                    ip[i, j] = GOLD[1] + (255,)


def _hintergrund():
    im = neu(B, H)
    im.alpha_composite(verlauf(160, H, (30, 34, 92), (84, 74, 148)), (0, 0))
    im.alpha_composite(verlauf(160, H, (98, 36, 58), (206, 104, 70)), (160, 0))
    for i in range(16):  # Strahlen von der Uhr weg
        a, c = math.radians(i * 22.5 + 11), math.radians(i * 22.5 + 17)
        r = 260
        s = neu(B, H)
        ImageDraw.Draw(s).polygon([(160, 88), (160 + math.cos(a) * r, 88 + math.sin(a) * r), (160 + math.cos(c) * r, 88 + math.sin(c) * r)],
                                  fill=(255, 236, 190, 22))
        im.alpha_composite(s)
    flocken(im, (4, 34, 316, 146), 46, 3, (222, 226, 250))
    return im


def _uhr(d, mx, my):
    d.ellipse((mx - 34, my - 34, mx + 34, my + 34), fill=(94, 58, 42), outline=(50, 30, 34))
    d.ellipse((mx - 32, my - 32, mx + 32, my + 32), fill=GOLD[1], outline=GOLD[0])
    d.arc((mx - 31, my - 31, mx + 31, my + 31), 170, 290, fill=GOLD[3], width=2)
    d.ellipse((mx - 28, my - 28, mx + 28, my + 28), fill=(250, 242, 220), outline=GOLD[0])
    for i in range(60):
        a = math.radians(i * 6)
        aussen, innen = 25, 25 if i % 5 else (20 if i % 15 == 0 else 22)
        d.line((round(mx + math.sin(a) * innen), round(my - math.cos(a) * innen), round(mx + math.sin(a) * aussen),
                round(my - math.cos(a) * aussen)), fill=TINTE if i % 5 == 0 else (206, 188, 160))
    minute, stunde = math.radians(330), math.radians(177.5)  # fünf vor sechs
    d.line((mx, my, mx + math.sin(stunde) * 13, my - math.cos(stunde) * 13), fill=TINTE, width=4)
    d.line((mx, my, mx + math.sin(minute) * 21, my - math.cos(minute) * 21), fill=TINTE, width=2)
    d.ellipse((mx - 3, my - 3, mx + 3, my + 3), fill=(196, 60, 56), outline=(96, 30, 44))


def _dinge(d):
    """Was um Muffin herum schwebt: Schlüssel, Häferl, Lade."""
    d.ellipse((8, 52, 16, 60), outline=GOLD[0], fill=GOLD[2])
    d.ellipse((10, 54, 14, 58), fill=(44, 44, 104))
    d.line((16, 57, 28, 61), fill=GOLD[2], width=2)
    d.line((24, 61, 23, 65), fill=GOLD[2], width=2)
    d.line((28, 62, 27, 66), fill=GOLD[2], width=2)
    d.rectangle((6, 84, 18, 95), fill=(204, 84, 76), outline=(104, 36, 44))
    d.arc((0, 86, 8, 93), 80, 280, fill=(104, 36, 44))
    d.line((8, 86, 8, 93), fill=(240, 150, 130))
    d.ellipse((6, 82, 18, 86), fill=(250, 240, 222), outline=(104, 36, 44))
    d.polygon([(4, 118), (28, 114), (30, 125), (6, 130)], fill=(150, 112, 82), outline=(70, 46, 44))
    d.line((6, 119, 27, 115), fill=(206, 160, 116))
    d.ellipse((15, 119, 19, 123), fill=GOLD[2], outline=GOLD[0])
    for x, y in ((24, 78), (22, 106), (30, 46), (4, 72)):
        d.point([(x, y), (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], fill=(255, 236, 160))


def titel():
    im = _hintergrund()
    d = ImageDraw.Draw(im)
    _uhr(d, 160, 84)
    d.rectangle((0, 150, B, H), fill=(52, 34, 46))
    d.rectangle((0, 148, B, 151), fill=(150, 98, 62))
    d.line((0, 148, B, 148), fill=(206, 150, 98))
    _schrift(im, 6, "PFEIFKONZERT", 5)
    muffin = gross("muffin")
    muffin.alpha_composite(hut_gross(), (17, 5))
    schatten(im, 66, 148, 66, 110)
    im.alpha_composite(muffin, (30, 150 - muffin.height))
    _dinge(ImageDraw.Draw(im))
    # Brownie mit den Leuten: Die Krähe steht auf ihrem Brett, der Spatz lacht darüber
    ImageDraw.Draw(im).rectangle((272, 126, B, 131), fill=(150, 98, 62), outline=(76, 44, 40))
    setze(im, kraehe("steht"), 294, 127)
    setze(im, spatz_bild("lacht"), 298, 88)
    brownie = gross("brownie")
    brownie.alpha_composite(nuss_gross(), (22, 23))
    brownie = brownie.transpose(SPIEGEL)
    schatten(im, 252, 148, 66, 110)
    im.alpha_composite(brownie, (190, 150 - brownie.height))
    setze(im, assel(), 287, 149, schattig=18)
    setze(im, assel(), 309, 149, schattig=18)
    for i, z in enumerate("CDEFGAHC"):  # die Oktave
        x, oben = 104 + i * 15, 124 + abs(i * 2 - 7) // 3
        im.alpha_composite(klangstab(z, 22 - i), (x, oben))
        ImageDraw.Draw(im).line((x + 3, 121, x + 3, oben), fill=GOLD[1])
    ImageDraw.Draw(im).rectangle((100, 119, 220, 121), fill=(150, 98, 62), outline=(76, 44, 40))
    setze(im, spatz_bild("sitzt"), 210, 119)
    for x, y in ((112, 64), (120, 46), (206, 60), (198, 44)):
        note(im, x, y)
    return im.convert("RGB")
