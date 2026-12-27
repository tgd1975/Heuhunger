"""Hatschi: Flankerl, Einzelsocke, Kluppe und der Sockenkönig."""
import math
from PIL import ImageDraw
from figuren import h as rausch
from hatschi_figuren import augen
from stift import dunkler, misch, neu, rand

ROT, BLAU, GELB, GRUEN, WEISS = (214, 78, 72), (70, 128, 190), (240, 190, 76), (104, 168, 104), (246, 240, 228)


def gesicht(pose):
    """Die Augen kennen nur die Posen der Lurche."""
    return {"schlaeft": "schlaeft", "warnt": "sprung"}.get(pose, pose)


def flankerl(pose, b, hoch):
    """Eine Fluse aus lauter losen Fäden, fast nur Luft, mit zwei Knopfaugen."""
    zwei = pose.endswith("2")
    farben = {"sauber": ((160, 170, 190), (236, 242, 248), (255, 255, 255)), "gereizt": ((128, 52, 60), (222, 120, 110), (250, 176, 150))}.get(pose.rstrip("2"), ((104, 92, 140), (176, 164, 210), (222, 214, 242)))
    im = neu(b, hoch)
    d = ImageDraw.Draw(im)
    mx, my = b // 2, hoch - 9
    for i in range(9):  # abstehende Fäden, schlagen auf und ab
        w = math.tau * i / 9 + (0.3 if zwei else 0)
        lang = 8 if i % 2 else 6.4
        x, y = mx + math.cos(w) * lang, my + math.sin(w) * lang * 0.86
        d.line((mx, my, round(x), round(y)), fill=farben[0])
        d.point((round(x + math.cos(w + 1.3)), round(y + math.sin(w + 1.3))), fill=farben[1])
    menge = {(x, y) for x in range(b) for y in range(hoch) if math.hypot(x - mx + 0.5, (y - my + 0.5) * 1.1) < 5.3 + (rausch(x, y, 4) - 0.5)}
    for x, y in menge:
        im.putpixel((x, y), (farben[0] if rand(menge, x, y) else farben[2] if (x - mx) + (y - my) * 1.4 < 0.5 else farben[1]) + (255,))
    augen(d, mx - 1, my, gesicht(pose), farben)
    return im


def strumpf(d, punkte, breit, farbe, streifen):
    """Ein Schlauch entlang der Punkte mit Querstreifen."""
    for i, (x, y) in enumerate(punkte):
        f = streifen if i % 5 in (2, 3) else farbe
        d.ellipse((x - breit, y - breit, x + breit, y + breit), fill=f)


def einzelsocke(pose, b, hoch):
    """Rot-weiß geringelt. Schläft zusammengerollt, rennt auf der Fußspitze."""
    im = neu(b, hoch)
    d = ImageDraw.Draw(im)
    farbe, streifen = {"gereizt": ((196, 60, 40), (250, 170, 90)), "sauber": ((240, 244, 250), (176, 208, 236))}.get(pose.rstrip("2"), (ROT, WEISS))
    unten = hoch - 4
    if pose == "schlaeft":
        strumpf(d, [(4 + i * 1.1, unten - (0 if i < 7 else (i - 7) * 0.7)) for i in range(11)], 3, farbe, streifen)
        kante(im)
        d.line((13, unten - 5, 15, unten - 4), fill=(60, 30, 40))
        d.line((13, unten - 1, 14, unten - 1), fill=(60, 30, 40))
        return im
    neigung = {"laufen": 1.5, "laufen2": -0.5, "gereizt": 2, "gereizt2": 0, "warnt": 0}.get(pose, 0)
    hub = 1 if pose.endswith("2") or pose == "warnt" else 0
    schaft = [(9 - neigung * i / 9, unten - 11 - hub + i) for i in range(11)]
    # Der Schaft bleibt einfärbig, damit man das Gesicht sieht.
    strumpf(d, schaft, 3.4, farbe, farbe)
    strumpf(d, [(9 + i * 0.7, unten - hub * (i > 3)) for i in range(8)], 3, farbe, streifen)
    d.rectangle((round(schaft[0][0]) - 4, unten - 15 - hub, round(schaft[0][0]) + 4, unten - 13 - hub), fill=streifen)  # Bündchen
    kante(im)
    augen(d, round(schaft[3][0]), unten - 6 - hub, gesicht(pose), (dunkler(farbe, 0.55)[:3],))
    return im


def kante(im):
    px = im.load()
    menge = {(x, y) for y in range(im.height) for x in range(im.width) if px[x, y][3]}
    for x, y in [p for p in menge if rand(menge, *p)]:
        px[x, y] = dunkler(px[x, y], 0.5)


def kluppe(pose, b, hoch):
    """Holzkluppe mit Feder. Vor dem Schnalzen reißt sie den Schnabel auf."""
    im = neu(b, hoch)
    d = ImageDraw.Draw(im)
    holz, licht, dunkel = {"gereizt": ((206, 96, 60), (240, 150, 100), (110, 40, 30)), "sauber": ((236, 226, 206), (255, 250, 238), (150, 140, 120))}.get(pose.rstrip("2"), ((214, 160, 96), (244, 206, 150), (110, 68, 34)))
    mx, oben, unten = b // 2, hoch - 17, hoch - 1
    auf = 3 if pose in ("warnt", "sprung") else 2 if pose.endswith("2") else 0
    for seite in (-1, 1):  # zwei Schenkel, unten der Schnabel
        d.polygon([(mx + seite, oben), (mx + seite * 4, oben), (mx + seite * 4, oben + 9), (mx + seite * (3 + auf), unten), (mx + seite * (1 + auf), unten), (mx + seite, oben + 9)], fill=holz)
        d.line((mx + seite * 3, oben + 1, mx + seite * 3, oben + 8), fill=licht)
    d.rectangle((mx - 4, oben + 8, mx + 4, oben + 10), fill=(176, 186, 200))
    d.point([(mx - 3, oben + 9), (mx, oben + 9), (mx + 3, oben + 9)], fill=(90, 100, 120))
    kante(im)
    augen(d, mx, oben + 5, gesicht(pose), (dunkel,))
    return im


NEUE = {"flankerl": flankerl, "einzelsocke": einzelsocke, "kluppe": kluppe}


# --- Sockenkönig -------------------------------------------------------------------

RINGEL = [(ROT, WEISS), (BLAU, GELB), (GRUEN, WEISS), (GELB, ROT), ((150, 110, 180), WEISS), ((90, 90, 110), GRUEN)]


def koenig(pose, b, hoch):
    """Ein Berg aus lauter einzelnen Socken, darauf eine Krone aus Kluppen."""
    im = neu(b, hoch)
    d = ImageDraw.Draw(im)
    zwei = pose.endswith("2")
    rx, ry = {"duckt": (23, 14), "springt": (17.5, 20), "landet": (24, 13), "holt": (19, 20), "benommen": (21, 17)}.get(pose, (20, 18.5) if zwei else (20.5, 17.5))
    mx, my = b / 2 - 0.5, hoch - 3 - ry
    menge = {}
    for y in range(hoch):
        for x in range(b):
            u, v = (x - mx) / rx, (y - my) / ry
            if v > 0:
                u *= 0.94
            if u * u + v * v <= 1 or (v > 0 and abs(u) < 0.96 and v < 0.96):
                menge[x, y] = (u, v)
    for (x, y), (u, v) in menge.items():
        # Wülste: jede Socke liegt als schräge Bahn im Haufen
        bahn = (y - my) * 0.42 + math.sin(x * 0.23 + (y - my) * 0.12) * 2.2
        nr = math.floor(bahn / 2.6)
        farbe, streifen = RINGEL[nr % len(RINGEL)]
        ton = streifen if math.floor((x + nr * 5) / 3) % 3 == 0 else farbe
        teil = bahn / 2.6 - nr
        ton = dunkler(ton, 0.68)[:3] if teil < 0.18 else misch(ton, (255, 255, 255), 0.18)[:3] if 0.3 < teil < 0.55 else ton
        licht = -u * 0.4 - v * 0.7
        ton = dunkler(ton, 0.72)[:3] if licht < -0.55 else ton
        im.putpixel((x, y), (dunkler(ton, 0.42)[:3] if rand(menge, x, y) else ton) + (255,))
    if pose == "benommen":  # alles eine Spur blasser
        for x, y in menge:
            im.putpixel((x, y), misch(im.getpixel((x, y)), (236, 240, 250), 0.35))
    fuss = 1 if zwei else 0
    for seite in (-1, 1):  # zwei dicke Sockenfüße
        x = round(mx + seite * 11)
        d.ellipse((x - 6, hoch - 7 - (fuss if seite > 0 else 0), x + 6, hoch - 1 - (fuss if seite > 0 else 0)), fill=(80, 84, 104), outline=(40, 40, 56))
    krone(d, round(mx), round(my - ry), pose)
    antlitz(d, round(mx), round(my - ry * 0.22), pose)
    return im


def krone(d, mx, oben, pose):
    """Fünf Kluppen auf einem goldenen Band. Benommen sitzt sie schief."""
    kipp = 4 if pose == "benommen" else 0
    d.rectangle((mx - 11 + kipp, oben - 1, mx + 11 + kipp, oben + 3), fill=(244, 196, 72), outline=(140, 88, 24))
    for i in range(5):
        x, h = mx - 10 + i * 5 + kipp, (7, 9, 11, 9, 7)[i]
        d.rectangle((x - 1, oben - h, x + 1, oben - 1), fill=(214, 160, 96), outline=(110, 68, 34))
        d.point((x, oben - h + 1), fill=(244, 206, 150))
    for x in (mx - 6, mx, mx + 6):
        d.point((x + kipp, oben + 1), fill=(220, 60, 70))


def antlitz(d, mx, my, pose):
    schwarz, weiss = (34, 28, 42), (255, 255, 255)
    for seite in (-1, 1):
        x = mx + seite * 7
        if pose == "benommen":
            d.ellipse((x - 4, my - 4, x + 4, my + 4), fill=weiss, outline=schwarz)
            d.arc((x - 2, my - 2, x + 2, my + 2), 0, 270, fill=schwarz)
            continue
        if pose.startswith("freut"):
            d.ellipse((x - 5, my - 5, x + 5, my + 4), fill=(250, 236, 214), outline=schwarz)
            d.arc((x - 3, my - 2, x + 3, my + 4), 180, 360, fill=schwarz, width=2)
            continue
        d.ellipse((x - 4, my - 4, x + 4, my + 4), fill=weiss, outline=schwarz)
        d.rectangle((x - 1, my - 1, x + 1, my + 2), fill=schwarz)
        d.point((x - 1, my - 1), fill=weiss)
        # Strenge Brauen, beim Ausholen noch strenger
        tief = 2 if pose in ("duckt", "holt") else 1
        d.line((x - 5, my - 6 + (tief if seite > 0 else 0), x + 5, my - 6 + (tief if seite < 0 else 0)), fill=schwarz, width=2)
    if pose in ("holt", "wirft"):
        weit = 5 if pose == "holt" else 7
        d.ellipse((mx - weit, my + 5, mx + weit, my + 6 + weit), fill=(84, 34, 50), outline=schwarz)
        d.arc((mx - weit + 2, my + 8, mx + weit - 2, my + 6 + weit), 0, 180, fill=(214, 100, 110))
    elif pose.startswith("freut"):
        d.chord((mx - 5, my + 3, mx + 5, my + 11), 0, 180, fill=(84, 34, 50), outline=schwarz)
    else:
        d.line((mx - 4, my + 8, mx + 4, my + 8), fill=schwarz, width=2)
        d.point([(mx - 5, my + 7 if pose == "benommen" else my + 9), (mx + 5, my + 9)], fill=schwarz)
