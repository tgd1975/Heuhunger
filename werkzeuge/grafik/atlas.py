"""Packt alle Einzelbilder in dinge.png und dinge.json (Phaser: JSON Hash) und prüft Namen und Größen.

Ist ein Bild höher als seine Zielgröße (masse.json), ragen Blätter oben heraus:
Breite und Unterkante stimmen, also unten mittig ausrichten. Die Zielgröße steht je Bild unter "ziel".
"""
import json
from PIL import Image
from stift import ORT

LUFT = 2
BREITE = 256


def pruefe(bilder):
    masse = json.loads((ORT / "masse.json").read_text())
    fehler = [f"{n} fehlt" for n in masse if n not in bilder] + [f"{n} ist nicht in masse.json" for n in bilder if n not in masse]
    for name, im in bilder.items():
        b, h = masse.get(name, im.size)
        if im.width != b or im.height < h:
            fehler.append(f"{name}: {im.width}x{im.height} statt {b}x{h}")
    if fehler:
        raise SystemExit("Grafik passt nicht zur Absprache:\n  " + "\n  ".join(fehler))
    return masse


def packe(bilder):
    """Reihenweise, hohe Bilder zuerst. Liefert Bild und Atlasdaten."""
    masse = pruefe(bilder)
    x = y = reihe = 0
    orte = {}
    for name in sorted(bilder, key=lambda n: (-bilder[n].height, n)):
        im = bilder[name]
        if x + im.width > BREITE:
            x, y, reihe = 0, y + reihe + LUFT, 0
        orte[name] = (x, y)
        x += im.width + LUFT
        reihe = max(reihe, im.height)
    bogen = Image.new("RGBA", (BREITE, y + reihe))
    rahmen = {}
    for name in masse:
        im, (x, y) = bilder[name], orte[name]
        bogen.paste(im, (x, y))
        rahmen[name] = {
            "frame": {"x": x, "y": y, "w": im.width, "h": im.height},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": im.width, "h": im.height},
            "sourceSize": {"w": im.width, "h": im.height},
            "ziel": {"b": masse[name][0], "h": masse[name][1]},
        }
    meta = {"image": "dinge.png", "format": "RGBA8888", "size": {"w": bogen.width, "h": bogen.height}, "scale": "1",
            "ausrichtung": "unten mittig; ziel = Maß im Spiel, was höher ist, ragt oben heraus"}
    return bogen, {"frames": rahmen, "meta": meta}


def als_json(daten):
    """Eine Zeile je Bild, damit Änderungen im Verlauf lesbar bleiben."""
    zeilen = ",\n".join(f"    {json.dumps(n)}: {json.dumps(r)}" for n, r in daten["frames"].items())
    return '{\n  "frames": {\n' + zeilen + '\n  },\n  "meta": ' + json.dumps(daten["meta"], ensure_ascii=False) + "\n}\n"
