"""Hatschi: kleine Meerschweinchen für 8-Pixel-Felder, Lurche und der fliegende Saugroboter.

Reihenfolge und Größe der Bilder stehen in hatschi/daten/bilder.json, damit Bild und Spiel zusammenpassen.
"""
import math
from PIL import Image, ImageDraw
from figuren import C, brownie, h as rausch, muffin, spine
from stift import dunkler, misch, neu, rand

FELL = {"muffin": muffin, "brownie": brownie}

# sp: Rückgrat (x, y, Radius). auge: offen, zu, weit. kappe: Duschhaube.
POSE = {
    "stehen": dict(sp=[(5, 8.6, 4.7), (10, 7.2, 6), (15, 7.3, 5.6), (19.6, 8.8, 3.5)], ohr=(14, 3), auge=(17, 6), nase=(22, 9), fuss=[(5, 14), (8, 14), (14, 14), (17, 14)]),
    "laufen": dict(sp=[(5, 8.2, 4.7), (10, 6.8, 5.9), (15, 7, 5.5), (19.8, 8.4, 3.5)], ohr=(14, 3), auge=(17, 6), nase=(22, 9), fuss=[(3, 13), (9, 14), (12, 14), (18, 13)]),
    "laufen2": dict(sp=[(5.5, 8.6, 4.7), (10, 7.2, 6), (15, 7.2, 5.6), (19.5, 8.8, 3.5)], ohr=(14, 3), auge=(17, 6), nase=(22, 9), fuss=[(7, 14), (9, 13), (14, 14), (15, 13)]),
    "springen": dict(sp=[(5, 11.5, 4.2), (9.5, 8.6, 5.4), (14.5, 6.6, 5.4), (19, 6.2, 3.6)], ohr=(13, 2), auge=(17, 4), nase=(22, 6), fuss=[(1, 15), (4, 16), (15, 12), (19, 11)]),
    "fallen": dict(sp=[(5, 6.4, 4.4), (10, 6.6, 5.7), (15, 8, 5.4), (19.4, 10, 3.5)], ohr=(14, 3), auge=(17, 7), nase=(22, 11), fuss=[(2, 11), (6, 13), (14, 14), (18, 14)], blick="weit"),
    "niesen": dict(sp=[(4, 7.8, 4.6), (9.5, 7.6, 5.4), (16, 9.2, 5), (21.5, 11, 3.6)], ohr=(14, 4), auge=(18, 8), nase=(25, 12), fuss=[(4, 14), (7, 14), (15, 14), (18, 14)], blick="zu", mund=(23, 13)),
    "kriechen": dict(sp=[(4.5, 4.6, 2.9), (10, 4, 3.6), (16, 4, 3.5), (21.5, 4.8, 2.6)], ohr=(15, 1), auge=(19, 3), nase=(24, 5), fuss=[(4, 7), (8, 7), (16, 7), (19, 7)], flach=True),
    "kriechen2": dict(sp=[(5.5, 4.6, 3), (10.5, 3.9, 3.7), (16, 4, 3.5), (21, 4.8, 2.6)], ohr=(15, 1), auge=(19, 3), nase=(23, 5), fuss=[(6, 7), (10, 7), (14, 7), (17, 7)], flach=True),
    "reiten": dict(sp=[(6, 8.6, 5), (10.5, 7.4, 6), (15, 6.6, 5.6), (19.2, 6.4, 3.6)], ohr=(13, 2), auge=(17, 4), nase=(22, 6), fuss=[(4, 13), (8, 14), (17, 11), (20, 9)], blick="zu"),
    "huelle": dict(sp=[(6.5, 10, 4.6), (9, 7, 5.6), (13.5, 6.6, 5.4), (17, 9.4, 3.8)], ohr=(12, 3), auge=(15, 7), nase=(19, 11), fuss=[(5, 14), (8, 14), (13, 13), (16, 13)], blick="weit"),
    "jubel": dict(sp=[(8.5, 15.2, 5.8), (9, 11, 5.8), (10.5, 6.6, 5), (14.6, 5.6, 3.3)], ohr=(8, 3), auge=(12, 4), nase=(17, 6), fuss=[(6, 20), (10, 20)], pfoten=[(16, 11), (15, 14)], blick="zu", hoch=22),
    "haube": dict(sp=[(5, 8.6, 4.7), (10, 7.2, 6), (15, 7.3, 5.6), (19.6, 8.8, 3.5)], ohr=(14, 3), auge=(17, 6), nase=(22, 9), fuss=[(5, 14), (8, 14), (14, 14), (17, 14)], kappe=True),
}


def figur(wer, pose, b, hoch):
    p = POSE[pose]
    tief = p.get("hoch", 9 if p.get("flach") else 18 if pose == "springen" else 16)
    im = neu(28, tief)
    px = im.load()
    pfote = C["blk2"] if wer == "muffin" else C["pinkd"]

    def setz(x, y, farbe):
        if 0 <= x < im.width and 0 <= y < im.height:
            px[x, y] = tuple(farbe[:3]) + (255,)

    for i, (x, y) in enumerate(p["fuss"]):
        farbe = C["wht2"] if wer == "muffin" and i == 1 else pfote
        for dx in range(3):
            setz(x + dx, y + 1, farbe)
        for dx in range(2):
            setz(x + dx, y, farbe)
            setz(x + dx, y - 1, farbe)
    sp = spine(p["sp"])
    innen = {}
    for y in range(im.height):
        for x in range(im.width):
            naehe, i = min((math.hypot(x - a, y - c) / r, n) for n, (a, c, r) in enumerate(sp))
            if naehe >= 1:
                continue
            a, c = sp[max(0, i - 2)], sp[min(len(sp) - 1, i + 2)]
            tx, ty = c[0] - a[0], c[1] - a[1]
            lang = math.hypot(tx, ty) or 1
            innen[x, y] = (i / (len(sp) - 1), ((x - sp[i][0]) * -ty + (y - sp[i][1]) * tx) / lang / sp[i][2])
    for (x, y), (u, s) in innen.items():
        farbe = C[FELL[wer](u, s, x, y)]
        if rand(innen, x, y):
            farbe = (176, 160, 160) if farbe == C["wht"] else dunkler(farbe, 0.6)
        setz(x, y, farbe)
    for x, y in p.get("pfoten", []):
        for dx in range(-1, 3):
            setz(x + dx, y - (dx > 1), pfote)
    if p.get("kappe") or pose == "jubel":
        kappe(im, p)
    else:
        ohr(setz, p["ohr"], wer, p.get("flach"))
    auge(setz, p, wer)
    nx, ny = p["nase"]
    setz(nx, ny, C["pinkd"])
    setz(nx - 1, ny, C["pink"])
    setz(nx, ny - 1, C["pink"])
    if "mund" in p:
        x, y = p["mund"]
        for dx, dy in ((0, 0), (1, 0), (0, 1), (1, 1), (-1, 0)):
            setz(x + dx, y + dy, (120, 54, 60))
    aus = neu(b, hoch)
    aus.alpha_composite(im, ((b - 24) // 2, hoch - im.height))
    return aus


def ohr(setz, ort, wer, flach):
    x, y = ort
    aussen, innen = ((96, 50, 34), C["rust2"]) if wer == "muffin" else (C["agu"], C["pink"])
    form = ["oo.", "oee", ".oo"] if flach else ["oo..", "oeeo", ".eeo", "..o."]
    for dy, zeile in enumerate(form):
        for dx, z in enumerate(zeile):
            if z != ".":
                setz(x + dx - 1, y + dy - 1, aussen if z == "o" else innen)


def auge(setz, p, wer):
    x, y = p["auge"]
    hell = C["bei2"] if wer == "brownie" else C["rust2"]
    if p.get("blick") == "zu":  # zufriedener oder zusammengekniffener Bogen
        strich = C["eye"] if wer == "brownie" else C["wht"]
        for dx, dy in ((-1, 1), (0, 0), (1, 0), (2, 1)):
            setz(x + dx, y + dy, strich)
        return
    if p.get("blick") == "weit":
        for dx in range(-1, 3):
            for dy in range(-1, 3):
                if (dx in (-1, 2)) + (dy in (-1, 2)) < 2:
                    setz(x + dx, y + dy, C["wht"])
    else:
        for dx, dy in ((-1, 0), (-1, 1), (0, -1), (1, -1)):
            setz(x + dx, y + dy, hell)
    for dx in (0, 1):
        for dy in (0, 1):
            setz(x + dx, y + dy, C["eye"])
    setz(x + 1, y, C["shine"])


HAUBE = ((74, 134, 196), (120, 178, 226), (196, 226, 246))


def kappe(im, p):
    """Duschhaube mit Punkten und Gummizug, sitzt schief."""
    x, y = p["ohr"]
    d = ImageDraw.Draw(im)
    d.ellipse((x - 5, y - 4, x + 5, y + 4), fill=HAUBE[1], outline=HAUBE[0])
    for a, c in ((-2, -2), (1, -1), (-1, 1), (3, 1)):
        d.point((x + a, y + c), fill=HAUBE[2])
    for a in range(-5, 6, 2):
        d.point((x + a, y + 3 + (abs(a) < 4)), fill=HAUBE[2])
        d.point((x + a + 1, y + 3 + (abs(a) < 4)), fill=HAUBE[0])


# --- Lurche --------------------------------------------------------------------

STAUB = {
    "lurch": ((70, 62, 78), (112, 102, 120), (146, 136, 152), (182, 172, 184)),
    "hupflurch": ((58, 72, 92), (92, 112, 134), (128, 150, 170), (172, 192, 206)),
    "gereizt": ((108, 44, 44), (168, 78, 66), (204, 112, 88), (232, 156, 122)),
    "sauber": ((150, 160, 178), (214, 222, 232), (236, 242, 248), (255, 255, 255)),
}


def lurch(art, pose, b, hoch):
    """Zerzaustes Staubknäuel mit großen Augen. Der Hupflurch trägt ein Haargummi."""
    pose = {"warnt": "sprung"}.get(pose, pose)
    farben = STAUB["gereizt" if pose.startswith("gereizt") else "sauber" if pose == "sauber" else art]
    zwei = pose.endswith("2")
    im = neu(b, hoch)
    mx, my = b / 2 - 0.5, hoch - (8 if pose == "sprung" else 7.5)
    rx, ry = (6.2, 6.8) if pose == "sprung" else (6.6, 5.9) if zwei else (6.2, 6.3)
    saat = {"lurch": 3, "hupflurch": 11}[art]
    menge = {}
    for y in range(hoch):
        for x in range(b):
            w = math.atan2(y - my, x - mx)
            fluse = 1.05 * abs(math.sin(w * 4.5 + saat + (0.35 if zwei else 0))) ** 1.6
            if pose == "sauber":
                fluse = 0.5 * abs(math.sin(w * 4))
            weit = math.hypot((x - mx) / (rx + fluse), (y - my) / (ry + fluse))
            if weit <= 1:
                menge[x, y] = weit
    d = ImageDraw.Draw(im)
    if pose != "gefangen" and pose != "gefangen2" and pose != "sauber":  # zwei Beinchen
        hub = (0, 1) if zwei else (1, 0)
        for i, x in enumerate((int(mx) - 3, int(mx) + 3)):
            d.rectangle((x, hoch - 3, x + 1, hoch - 1 - hub[i]), fill=farben[0])
    for (x, y), weit in menge.items():
        licht = -(x - mx) * 0.5 - (y - my) * 0.85 + (rausch(x, y, saat) - 0.5) * 3.4
        farbe = farben[0] if rand(menge, x, y) else farben[3 if licht > 3.6 else 2 if licht > 0 else 1]
        im.putpixel((x, y), farbe + (255,))
    if pose != "sauber":  # ein Haar und ein Brösel, was man halt so aufsammelt
        d.line((int(mx) - 5, int(my) + 3, int(mx) - 2, int(my) + 4), fill=(214, 182, 118))
        d.point((int(mx) + 5, int(my) - 3), fill=(232, 160, 150))
    if art == "hupflurch":  # Haarbüschel mit rosa Gummi
        x, y = int(mx), int(my - ry) - 1
        d.line((x - 2, y - 2, x, y), fill=farben[1])
        d.line((x + 3, y - 2, x + 1, y), fill=farben[1])
        d.line((x, y - 3, x, y), fill=farben[2])
        d.rectangle((x - 1, y + 1, x + 2, y + 2), fill=(236, 98, 138))
        d.point((x - 1, y + 1), fill=(252, 170, 190))
    augen(d, int(mx), int(my), pose, farben)
    return im


def augen(d, mx, my, pose, farben):
    weiss, schwarz = (255, 255, 255), (30, 26, 38)
    if pose == "schlaeft":
        for x in (mx - 3, mx + 2):
            d.line((x, my, x + 2, my), fill=schwarz)
        return
    for seite, x in ((-1, mx - 3), (1, mx + 1)):
        y = my - 3
        if pose == "sauber":
            d.line((x, y + 2, x + 1, y + 1), fill=schwarz)
            d.point((x + 2, y + 2), fill=schwarz)
            continue
        d.rectangle((x, y, x + 2, y + 3), fill=weiss)
        if pose.startswith("gefangen"):  # schaut verdattert im Kreis
            px, py = (x + 1, y) if pose == "gefangen" else (x + 1 + (seite > 0), y + 2)
            d.rectangle((px, py, px, py + 1), fill=schwarz)
        else:
            d.rectangle((x + 1, y + 1, x + 2, y + 2), fill=schwarz)
            d.point((x + 1, y + 1), fill=weiss) if pose == "sprung" else None
        if pose.startswith("gereizt"):
            d.line((x if seite < 0 else x + 2, y - 1, x + 2 if seite < 0 else x, y), fill=farben[0])
    if pose == "sauber":
        d.line((mx - 1, my + 1, mx + 1, my + 1), fill=(196, 110, 120))
    elif pose.startswith("gefangen"):
        d.rectangle((mx, my + 2, mx + 1, my + 3), fill=(96, 44, 60))
    elif pose.startswith("gereizt"):
        d.line((mx - 1, my + 3, mx + 2, my + 3), fill=farben[0])
    else:
        d.line((mx, my + 2, mx + 1, my + 2), fill=farben[0])


# --- Saugroboter ----------------------------------------------------------------

def roboter(phase, b, hoch):
    """Flach und rund, hängt an seiner eigenen Bürste, die er zum Propeller gemacht hat."""
    im = neu(b, hoch)
    d = ImageDraw.Draw(im)
    strich, tief, grund, licht, glanz = (52, 56, 72), (96, 102, 120), (140, 146, 164), (190, 196, 210), (236, 240, 246)
    mx = b // 2
    weit = (13, 5)[phase]
    d.line((mx - weit, 1, mx + weit, 1), fill=(214, 154, 38))
    for x in range(mx - weit, mx + weit + 1, 2):
        d.point((x, 0), fill=(252, 212, 72))
        d.point((x, 2), fill=(138, 88, 24))
    d.rectangle((mx - 1, 2, mx, 6), fill=tief, outline=strich)
    d.rounded_rectangle((1, 7, b - 2, hoch - 5), 4, fill=grund, outline=strich)
    d.rectangle((5, 8, b - 6, 9), fill=licht)
    d.line((6, 8, 14, 8), fill=glanz)
    d.rectangle((2, hoch - 9, b - 3, hoch - 6), fill=tief)
    d.line((2, hoch - 9, b - 3, hoch - 9), fill=strich)
    d.rectangle((1, 10, 2, 12), fill=(214, 154, 38))  # Stoßleiste
    d.rectangle((b - 3, 10, b - 2, 12), fill=(214, 154, 38))
    for x in (mx - 7, mx + 3):  # Leuchtaugen, streng
        d.rectangle((x, 9, x + 3, 12), fill=(40, 24, 40))
        d.rectangle((x, 10, x + 3, 11), fill=(240, 72, 62))
        d.point((x + (3 if x < mx else 0), 9), fill=(240, 72, 62))
        d.point((x + 1, 10), fill=(255, 190, 170))
    d.rectangle((mx - 7, hoch - 8, mx + 6, hoch - 6), fill=(34, 34, 48))  # Saugschlitz mit Bürste
    for x in range(mx - 6 + phase, mx + 6, 2):
        d.point((x, hoch - 7), fill=(252, 212, 72))
    for x in (4, b - 8):  # Räder
        d.rectangle((x, hoch - 5, x + 3, hoch - 3), fill=(34, 34, 48))
        d.point((x + 1 + phase, hoch - 4), fill=licht)
    for i in range(3):  # Sog
        d.point((mx - 4 + i * 4 + phase, hoch - 1 - (i + phase) % 2 * 2), fill=glanz)
    return im
