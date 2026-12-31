"""Titelbild mit den beiden groß, und der Bogen mit allen Figuren."""
import math
from PIL import Image, ImageDraw
import figuren
from figuren import C, POSE, spine
from mittel import B, BAYER, CREME, GOLD, H, SPIEGEL, TINTE, TOENE, beleuchte, blase, breite, dunkler, klangstab, misch, neu, note, rausch, schatten, schreibe, setze, umrande, verlauf
from leute import assel, bilch, frau_masche, gugelhupf_vorne, held, kraehe, kraehe_sitzt, laterne, magierhut, marienkaefer, nusshelm, oberassel, spatz
from haus import flocken


def gross(wer, k=2.7):
    """Männchen aus denselben Stützpunkten wie im Spiel, nur in der Größe neu gerechnet. Kein vergrößertes Bild."""
    p = POSE["maennchen"]
    rand_ = 6
    b, h = int(p["sz"][0] * k) + 2 * rand_, int(p["sz"][1] * k) + rand_
    punkte = [(x * k + rand_, y * k + 2, r * k) for x, y, r in p["sp"]]
    sp = spine(punkte, 220)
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
    for y in range(h - 4):
        for x in range(b):
            nah, i = min((math.hypot(x - sx, y - sy) / r, j) for j, (sx, sy, r) in enumerate(sp[::4]))
            if nah >= 1 + (rausch(x // 2, y // 2, 7) - 0.5) * 0.05:
                continue
            i *= 4
            a, c = sp[max(0, i - 3)], sp[min(len(sp) - 1, i + 3)]
            tx, ty = c[0] - a[0], c[1] - a[1]
            lang = math.hypot(tx, ty) or 1
            s = ((x - sp[i][0]) * -ty + (y - sp[i][1]) * tx) / lang / sp[i][2]
            menge[x, y] = (i / (len(sp) - 1), s)
    for (x, y), (u, s) in menge.items():
        name = fell(u, s, int(x / 1.5), int(y / 1.5))
        f = C[name]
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

    # Arme
    for (ax, ay), (zx, zy) in (((14, 17.4), (20.5, 18.6)), ((14.6, 14), (21, 14.2))):
        a, z = ort(ax, ay), ort(zx, zy)
        grund = C["blk"] if wer == "muffin" else C["bei"]
        d.line((a, z), fill=dunkler(grund, 0.5), width=9)
        d.line((a, z), fill=misch(grund, (255, 240, 214), 0.12), width=7)
        d.ellipse((z[0] - 4, z[1] - 4, z[0] + 5, z[1] + 4), fill=pfote_hell, outline=dunkler(pfote, 0.6))
        d.line((z[0] + 2, z[1], z[0] + 5, z[1]), fill=dunkler(pfote, 0.6))
    # Ohr
    x, y = ort(9, 6)
    aussen, innen = ((96, 50, 34), C["rust2"]) if wer == "muffin" else (C["agu"], C["pink"])
    d.ellipse((x - 8, y - 5, x + 6, y + 10), fill=innen, outline=aussen)
    d.ellipse((x - 5, y - 1, x + 3, y + 8), fill=dunkler(innen, 0.84))
    # Augenfleck, Auge, Nase, Mund
    x, y = ort(16.6, 6.8)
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
    for p in (((10, 5), (7, 12), (9, 20)), ((14, 4), (14, 12), (12, 17)), ((28, 4), (30, 11), (28, 20)), ((34, 9), (35, 15), (33, 21)), ((4, 15), (5, 20)), ((24, 8), (25, 16))):
        d.line(p, fill=m)
    d.line(((8, 6), (13, 2)), fill=l, width=2)
    return im


def titelschrift(im, x, y, text, mal=4):
    """Holzbuchstaben mit Licht oben und Schatten unten"""
    for a, f in ((3, (28, 20, 44)), (0, None)):
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                schreibe(im, x + dx + a // 3, y + dy + a, text, (60, 34, 40) if f is None else f, mal)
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


def titel():
    im = neu(B, H)
    links, rechts = verlauf(160, H, (30, 34, 92), (84, 74, 148)), verlauf(160, H, (98, 36, 58), (206, 104, 70))
    im.alpha_composite(links, (0, 0))
    im.alpha_composite(rechts, (160, 0))
    d = ImageDraw.Draw(im)
    for i in range(16):  # Strahlen von der Uhr weg
        a = math.radians(i * 22.5 + 11)
        c = math.radians(i * 22.5 + 17)
        r = 260
        s = neu(B, H)
        ImageDraw.Draw(s).polygon([(160, 88), (160 + math.cos(a) * r, 88 + math.sin(a) * r), (160 + math.cos(c) * r, 88 + math.sin(c) * r)], fill=(255, 236, 190, 22))
        im.alpha_composite(s)
    flocken(im, (4, 34, 316, 150), 46, 3, (222, 226, 250))
    # Die Uhr in der Mitte
    d = ImageDraw.Draw(im)
    mx, my = 160, 84
    d.ellipse((mx - 34, my - 34, mx + 34, my + 34), fill=(94, 58, 42), outline=(50, 30, 34))
    d.ellipse((mx - 32, my - 32, mx + 32, my + 32), fill=GOLD[1], outline=GOLD[0])
    d.arc((mx - 31, my - 31, mx + 31, my + 31), 170, 290, fill=GOLD[3], width=2)
    d.ellipse((mx - 28, my - 28, mx + 28, my + 28), fill=(250, 242, 220), outline=GOLD[0])
    for i in range(60):
        a = math.radians(i * 6)
        aussen, innen = 25, 25 if i % 5 else (20 if i % 15 == 0 else 22)
        d.line((round(mx + math.sin(a) * innen), round(my - math.cos(a) * innen), round(mx + math.sin(a) * aussen), round(my - math.cos(a) * aussen)), fill=TINTE if i % 5 == 0 else (206, 188, 160))
    minute, stunde = math.radians(330), math.radians(177.5)
    d.line((mx, my, mx + math.sin(stunde) * 13, my - math.cos(stunde) * 13), fill=TINTE, width=4)
    d.line((mx, my, mx + math.sin(minute) * 21, my - math.cos(minute) * 21), fill=TINTE, width=2)
    d.ellipse((mx - 3, my - 3, mx + 3, my + 3), fill=(196, 60, 56), outline=(96, 30, 44))
    # Boden
    d.rectangle((0, 150, B, H), fill=(52, 34, 46))
    d.rectangle((0, 148, B, 151), fill=(150, 98, 62))
    d.line((0, 148, B, 148), fill=(206, 150, 98))
    titelschrift(im, 160 - breite("PFEIFKONZERT", 5) // 2, 6, "PFEIFKONZERT", 5)
    # Muffin mit den Dingen
    muffin = gross("muffin")
    muffin.alpha_composite(hut_gross(), (17, 5))
    schatten(im, 66, 148, 66, 110)
    im.alpha_composite(muffin, (30, 150 - muffin.height))
    dinge(im)
    # Brownie mit den Leuten
    setze(im, kraehe("zieht"), 292, 126, spiegeln=False)
    setze(im, spatz(True), 298, 88)
    d = ImageDraw.Draw(im)
    d.rectangle((272, 126, B, 131), fill=(150, 98, 62), outline=(76, 44, 40))
    brownie = gross("brownie")
    brownie.alpha_composite(nuss_gross(), (22, 23))
    brownie = brownie.transpose(SPIEGEL)
    schatten(im, 252, 148, 66, 110)
    im.alpha_composite(brownie, (190, 150 - brownie.height))
    setze(im, assel(), 288, 149, schattig=18)
    setze(im, assel(), 309, 149, schattig=18)
    # die Oktave rundherum
    for i, z in enumerate(TOENE):
        x = 104 + i * 15
        im.alpha_composite(klangstab(z, 22 - i), (x, 124 + abs(i * 2 - 7) // 3))
        ImageDraw.Draw(im).line((x + 3, 121, x + 3, 124 + abs(i * 2 - 7) // 3), fill=GOLD[1])
    ImageDraw.Draw(im).rectangle((100, 119, 220, 121), fill=(150, 98, 62), outline=(76, 44, 40))
    setze(im, spatz(), 210, 119)
    for x, y in ((112, 64), (120, 46), (206, 60), (198, 44)):
        note(im, x, y)
    schreibe(im, 62, 157, "MUFFIN, MAGIER", (182, 196, 255), mitte=True)
    schreibe(im, 62, 168, "AUF IHN HÖRT JEDE LADE.", CREME, mitte=True)
    schreibe(im, 254, 157, "BROWNIE, KRIEGERIN", (255, 190, 140), mitte=True)
    schreibe(im, 254, 168, "AUF SIE HÖRT JEDER MAGEN.", CREME, mitte=True)
    return im


def dinge(im):
    """Was um Muffin herum schwebt: Schlüssel, Häferl, Lade, Lampe"""
    d = ImageDraw.Draw(im)
    d.ellipse((8, 52, 16, 60), outline=GOLD[0], fill=GOLD[2])  # Schlüssel
    d.ellipse((10, 54, 14, 58), fill=(44, 44, 104))
    d.line((16, 57, 28, 61), fill=GOLD[2], width=2)
    d.line((24, 61, 23, 65), fill=GOLD[2], width=2)
    d.line((28, 62, 27, 66), fill=GOLD[2], width=2)
    d.rectangle((6, 84, 18, 95), fill=(204, 84, 76), outline=(104, 36, 44))  # Häferl
    d.arc((0, 86, 8, 93), 80, 280, fill=(104, 36, 44))
    d.line((8, 86, 8, 93), fill=(240, 150, 130))
    d.ellipse((6, 82, 18, 86), fill=(250, 240, 222), outline=(104, 36, 44))
    d.polygon([(4, 118), (28, 114), (30, 125), (6, 130)], fill=(150, 112, 82), outline=(70, 46, 44))  # Lade
    d.line((6, 119, 27, 115), fill=(206, 160, 116))
    d.ellipse((15, 119, 19, 123), fill=GOLD[2], outline=GOLD[0])
    for x, y in ((24, 78), (22, 106), (30, 46), (4, 72)):
        d.point([(x, y), (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], fill=(255, 236, 160))


def leute():
    im = neu(B, 208, (0, 0, 0, 255))
    im.alpha_composite(verlauf(B, 208, (62, 58, 92), (98, 86, 112)))
    d = ImageDraw.Draw(im)
    for y in (62, 126, 190):
        d.rectangle((6, y, B - 7, y + 3), fill=(150, 98, 62), outline=(70, 42, 44))
        d.line((7, y, B - 8, y), fill=(206, 150, 98))
    reihen = (
        (62, ((held("muffin"), 36, "MUFFIN"), (held("brownie"), 100, "BROWNIE"), (bilch("laterne"), 164, "DER BILCH"), (bilch("schlaeft"), 220, "ENDLICH"), (None, 284, "DER GUGELHUPF"))),
        (126, ((frau_masche(), 40, "FRAU MASCHE"), (oberassel(), 104, "DIE OBERASSEL"), (assel(), 156, "ASSEL"), (marienkaefer(), 202, "MARIENKÄFER"), (None, 274, "WIEDER DA"))),
        (190, ((kraehe(stab=True), 40, "NEBELKRÄHE"), (kraehe_sitzt(), 104, "DIESELBE, SPÄTER"), (spatz(), 156, "SPATZ"), (spatz(True), 204, "SPATZ, SPÄTER"), (None, 274, "NOCH STILL"))),
    )
    for y, reihe in reihen:
        for bild, x, name in reihe:
            if bild is not None:
                setze(im, bild, x, y, schattig=min(40, bild.width))
            if name:
                schreibe(im, x, y + 6, name, CREME, mitte=True)
    from haus import ahnenbild
    ahnenbild(im, 284, 40)
    for i, z in enumerate(TOENE):
        im.alpha_composite(klangstab(z, 40 - 2 * i), (236 + i * 10, 84 + 2 * i))
        im.alpha_composite(klangstab("", 34 - 2 * i, False), (236 + i * 10, 150 + 2 * i))
    return im
