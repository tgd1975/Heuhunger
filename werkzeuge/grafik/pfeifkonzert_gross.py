"""Muffin und Brownie groß fürs Titelbild, mit großem Hut und großer Nussschale."""
import math
from PIL import ImageDraw
import figuren
from figuren import C, POSE, h as rausch, spine
from pfeifkonzert_mittel import dunkler, misch, neu


def gross(wer, k=2.7):
    """Männchen aus denselben Stützpunkten wie im Spiel, nur in der Größe neu gerechnet. Kein vergrößertes Bild."""
    p = POSE["maennchen"]
    rand_ = 6
    b, h = int(p["sz"][0] * k) + 2 * rand_, int(p["sz"][1] * k) + rand_
    sp = spine([(x * k + rand_, y * k + 2, r * k) for x, y, r in p["sp"]], 220)
    fell = figuren.muffin if wer == "muffin" else figuren.brownie
    im = neu(b, h)
    px = im.load()
    pfote = C["blk2"] if wer == "muffin" else C["pinkd"]
    pfote_hell = misch(pfote, (255, 255, 255), 0.25)
    d = ImageDraw.Draw(im)
    fuss = h - 1
    for i, x in enumerate((20, 38)):  # Füße
        f = C["wht2"] if wer == "muffin" and i == 1 else pfote
        d.ellipse((x, fuss - 7, x + 19, fuss), fill=f, outline=dunkler(f, 0.55))
        for z in (11, 15):
            d.line((x + z, fuss - 4, x + z + 1, fuss - 1), fill=dunkler(f, 0.6))
    menge = {}
    stuetzen = sp[::4]
    for y in range(h - 4):
        for x in range(b):
            nah, i = min((math.hypot(x - sx, y - sy) / r, j) for j, (sx, sy, r) in enumerate(stuetzen))
            if nah >= 1 + (rausch(x // 2, y // 2, 7) - 0.5) * 0.05:
                continue
            i *= 4
            a, c = sp[max(0, i - 3)], sp[min(len(sp) - 1, i + 3)]
            tx, ty = c[0] - a[0], c[1] - a[1]
            lang = math.hypot(tx, ty) or 1
            s = ((x - sp[i][0]) * -ty + (y - sp[i][1]) * tx) / lang / sp[i][2]
            menge[x, y] = (i / (len(sp) - 1), s)
    for (x, y), (u, s) in menge.items():
        f = C[fell(u, s, int(x / 1.5), int(y / 1.5))]
        haar = rausch(x, y // 3, 11)  # senkrechte Härchen
        licht = -s * 0.55 + (haar - 0.5) * 0.5
        if licht > 0.34:
            f = misch(f, (255, 240, 214), 0.16)
        elif licht < -0.34:
            f = dunkler(f, 0.8)
        elif haar > 0.86:
            f = misch(f, (255, 240, 214), 0.1)
        px[x, y] = tuple(f[:3]) + (255,)
    for x, y in menge:
        if any((x + a, y + c) not in menge for a, c in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            f = px[x, y]
            px[x, y] = (176, 160, 158, 255) if sum(f[:3]) > 660 else dunkler(f, 0.5)
    d = ImageDraw.Draw(im)

    def ort(x, y):
        return round(x * k + rand_), round(y * k + 2)

    for (ax, ay), (zx, zy) in (((14, 17.4), (20.5, 18.6)), ((14.6, 14), (21, 14.2))):  # Arme
        a, z = ort(ax, ay), ort(zx, zy)
        grund = C["blk"] if wer == "muffin" else C["bei"]
        d.line((a, z), fill=dunkler(grund, 0.5), width=9)
        d.line((a, z), fill=misch(grund, (255, 240, 214), 0.12), width=7)
        d.ellipse((z[0] - 4, z[1] - 4, z[0] + 5, z[1] + 4), fill=pfote_hell, outline=dunkler(pfote, 0.6))
        d.line((z[0] + 2, z[1], z[0] + 5, z[1]), fill=dunkler(pfote, 0.6))
    x, y = ort(9, 6)  # Ohr
    aussen, innen = ((96, 50, 34), C["rust2"]) if wer == "muffin" else (C["agu"], C["pink"])
    d.ellipse((x - 8, y - 5, x + 6, y + 10), fill=innen, outline=aussen)
    d.ellipse((x - 5, y - 1, x + 3, y + 8), fill=dunkler(innen, 0.84))
    x, y = ort(16.6, 6.8)  # Augenfleck und Auge
    if wer == "muffin":
        d.ellipse((x - 9, y - 8, x + 6, y + 9), fill=C["blk"])
    else:
        d.ellipse((x - 6, y - 6, x + 6, y + 7), fill=C["bei2"])
    d.ellipse((x - 4, y - 4, x + 4, y + 5), fill=C["eye"])
    if wer == "muffin":
        d.arc((x - 5, y - 5, x + 5, y + 6), 0, 360, fill=(112, 100, 120))
        d.line((x - 5, y - 3, x + 4, y - 5), fill=C["blk2"], width=2)  # misstrauisches Lid
    d.rectangle((x, y - 2, x + 2, y), fill=C["shine"])
    d.point((x - 2, y + 3), fill=(120, 110, 140))
    nx, ny = ort(22.4, 6.6)
    d.ellipse((nx - 3, ny - 3, nx + 3, ny + 2), fill=C["pink"], outline=C["pinkd"])
    d.line((nx - 1, ny + 4, nx - 5, ny + 7), fill=(150, 112, 112))
    d.ellipse((nx - 2, ny + 5, nx + 1, ny + 9), fill=(120, 66, 74), outline=(84, 44, 56))  # der Mund pfeift
    for a, c in ((10, 1), (11, 5), (9, -3)):
        d.line((nx - 5, ny + 3, nx + a - 2, ny + c + 2), fill=(236, 230, 230))
    ganz = neu(b + 20, h + 36)
    ganz.alpha_composite(im, (4, 36))
    return ganz


def hut_gross():
    im = neu(48, 46)
    d = ImageDraw.Draw(im)
    blau, tief, hell = (70, 84, 176), (36, 40, 98), (126, 146, 226)
    d.ellipse((0, 31, 46, 44), fill=blau, outline=tief)
    d.polygon([(7, 37), (39, 37), (31, 16), (38, 0), (20, 10)], fill=blau, outline=tief)
    d.arc((7, 31, 39, 42), 0, 180, fill=tief)
    d.line((12, 34, 21, 12), fill=hell, width=2)
    d.line((30, 16, 26, 14), fill=tief)
    d.line((4, 37, 9, 41), fill=hell)
    d.line((36, 18, 31, 18), fill=tief)
    for x, y, r in ((25, 26, 4), (15, 33, 1), (34, 33, 2), (30, 9, 1), (8, 38, 1), (28, 41, 1)):
        d.line((x - r, y, x + r, y), fill=(255, 220, 100))
        d.line((x, y - r, x, y + r), fill=(255, 220, 100))
        if r > 2:
            d.rectangle((x - 1, y - 1, x + 1, y + 1), fill=(255, 244, 190))
    return im


def nuss_gross():
    im = neu(42, 27)
    d = ImageDraw.Draw(im)
    f, t, m, l = (176, 122, 72), (92, 56, 36), (128, 84, 50), (226, 178, 120)
    d.pieslice((0, 0, 41, 48), 180, 360, fill=f, outline=t)
    d.rectangle((0, 22, 41, 25), fill=f, outline=t)
    d.line((21, 0, 21, 22), fill=t)
    d.line((19, 1, 19, 22), fill=l)
    for p in (((10, 5), (7, 12), (9, 20)), ((14, 4), (14, 12), (12, 17)), ((28, 4), (30, 11), (28, 20)), ((34, 9), (35, 15), (33, 21)),
              ((4, 15), (5, 20)), ((24, 8), (25, 16))):
        d.line(p, fill=m)
    d.line(((8, 6), (13, 2)), fill=l, width=2)
    return im
