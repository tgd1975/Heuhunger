"""Hatschi: das Haus im Querschnitt, vier Zimmer mit Platz für je fünf Türen. Maße aus hatschi/daten/zimmer.json."""
from PIL import ImageDraw
from figuren import h as rausch
from hatschi_blasen import blase
from hatschi_bad import ente
from stift import dunkler, misch, neu

FARBEN = {
    "bad": ((186, 220, 226), (96, 160, 180), (112, 160, 178)),
    "vorzimmer": ((238, 212, 170), (190, 130, 90), (176, 124, 80)),
    "sofa": ((176, 160, 206), (110, 90, 150), (130, 100, 120)),
    "keller": ((150, 164, 166), (90, 108, 112), (110, 116, 116)),
}


def karte(zimmer):
    im = neu(320, 180, (38, 34, 52, 255))
    d = ImageDraw.Draw(im)
    for x in range(0, 320, 9):  # Sterne überm Dach
        if rausch(x, 3, 8) > 0.6:
            d.point((x, round(rausch(x, 5, 8) * 16) + 1), fill=(200, 200, 230))
    d.rectangle((2, 16, 317, 167), fill=(120, 76, 56), outline=(70, 42, 34))
    for z in zimmer:
        wandfarbe, muster, boden = FARBEN[z["id"]]
        x0, y0, x1, y1 = z["x"], z["y"], z["x"] + z["b"] - 1, z["y"] + z["h"] - 1
        d.rectangle((x0, y0, x1, y1), fill=wandfarbe)
        for x in range(x0, x1, 12):
            for y in range(y0, y1 - 8, 12):
                if z["id"] == "bad":
                    d.rectangle((x, y, min(x1, x + 11), y + 11), outline=misch(wandfarbe, muster, 0.25))
                elif z["id"] == "vorzimmer":
                    d.rectangle((x, y, min(x1, x + 5), y + 11), fill=misch(wandfarbe, (255, 255, 255), 0.25))
                elif z["id"] == "sofa":
                    d.point([(x + 4, y + 4), (x + 5, y + 4), (x + 4, y + 5)], fill=misch(wandfarbe, muster, 0.6))
                elif (x + y) // 12 % 2:
                    d.rectangle((x, y, min(x1, x + 11), y + 5), outline=misch(wandfarbe, muster, 0.45))
        d.rectangle((x0, y1 - 7, x1, y1), fill=boden)
        d.line((x0, y1 - 7, x1, y1 - 7), fill=dunkler(boden, 0.7))
        deko(im, d, z["id"], x1 - 14, y1 - 8, wandfarbe)
        d.rectangle((x0, y0, x1, y1), outline=dunkler(wandfarbe, 0.55))
    return im


def deko(im, d, art, x, y, wandfarbe):
    """Ein kleines Ding je Zimmer, ganz rechts."""
    if art == "bad":
        ente(d, x - 8, y)
        im.alpha_composite(blase(5, 1), (x - 4, y - 38))
    elif art == "vorzimmer":
        for i, f in enumerate(((90, 130, 180), (214, 100, 90))):
            d.line((x - 2 + i * 6, y - 24, x - 1 + i * 6, y - 4), fill=f, width=3)
            d.arc((x - 3 + i * 6, y - 30, x + 3 + i * 6, y - 22), 180, 360, fill=(90, 60, 50), width=2)
        d.rectangle((x - 6, y - 12, x + 9, y), fill=(160, 110, 80), outline=(100, 64, 44))
    elif art == "sofa":
        d.rounded_rectangle((x - 10, y - 16, x + 12, y - 3), 3, fill=(196, 96, 110), outline=(120, 50, 66))
        d.rectangle((x - 8, y - 2, x - 6, y), fill=(90, 60, 50))
        d.rectangle((x + 8, y - 2, x + 10, y), fill=(90, 60, 50))
    else:
        d.rectangle((x - 8, y - 20, x + 10, y), fill=(230, 234, 240), outline=(120, 130, 146))
        d.ellipse((x - 5, y - 15, x + 7, y - 3), fill=(140, 180, 210), outline=(100, 110, 130))
        d.point((x - 5, y - 18), fill=(214, 80, 70))
