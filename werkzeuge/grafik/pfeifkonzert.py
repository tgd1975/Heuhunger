"""Baut alle Bilder von Pfeifkonzert: Figurenbögen, Kulissen, den Atlas der Dinge und das Titelbild.

Wo ein Ding steht, liest der Bau aus pfeifkonzert/daten/raeume: Jedes Ding bekommt das Licht seines Platzes.
Welche Zustände es gibt, steht in pfeifkonzert/daten/bilder.json. Passt das nicht zusammen, bricht der Bau ab.
"""
import json
from pathlib import Path
from PIL import Image
from atlas import als_json
from pfeifkonzert_figuren import FELD, figur
import pfeifkonzert_dachboden
import pfeifkonzert_garten
from pfeifkonzert_mittel import beleuchte, neu
import pfeifkonzert_keller
import pfeifkonzert_kueche
import pfeifkonzert_leiste
import pfeifkonzert_stiege
import pfeifkonzert_titel
import pfeifkonzert_vorzimmer

RAEUME = [pfeifkonzert_kueche, pfeifkonzert_vorzimmer, pfeifkonzert_keller, pfeifkonzert_garten, pfeifkonzert_stiege, pfeifkonzert_dachboden]
DATEN = Path(__file__).resolve().parents[2] / "pfeifkonzert" / "daten"
BREITE, LUFT = 1024, 2


def lies(name):
    return json.loads((DATEN / name).read_text())


def figurenbogen(wer, posen):
    bogen = neu(FELD * len(posen), FELD)
    for i, pose in enumerate(posen):
        bogen.paste(figur(wer, pose), (i * FELD, 0))
    return bogen


def raumbilder(modul):
    """Die Dinge eines Raums, jedes im Licht seines Platzes: {Rahmenname: Bild}."""
    orte = list(lies(f"raeume/{modul.NAME}.json")["dinge"].values())
    rahmen = {}
    for bild, zustaende in modul.dinge().items():
        hier = [o for o in orte if o["bild"] == bild]
        if not hier:
            raise SystemExit(f"Pfeifkonzert: {bild} wird gezeichnet, steht aber nicht in raeume/{modul.NAME}.json")
        for zustand, im in zustaende.items():
            ort = next((o for o in hier if o.get("zustand") == zustand), hier[0])
            im, glut = im if isinstance(im, tuple) else (im, None)
            if bild not in modul.OHNE_LICHT:
                licht = modul.LICHT_JE.get(f"{bild}-{zustand}", modul.LICHT_JE.get(bild, modul.LICHT))
                im = beleuchte(im, **licht, ox=ort["x"] - im.width // 2, oy=ort["y"] - im.height)
            if glut is not None:  # was selber leuchtet, bleibt hell
                im.alpha_composite(glut)
            rahmen[f"{bild}-{zustand}"] = im
    return rahmen


def pruefe(rahmen, daten):
    soll = {f"{b}-{z}" for teil in ("dinge", "leisten") for b, liste in daten[teil].items() for z in liste} | set(daten["einzeln"])
    fehler = [f"{n} fehlt" for n in sorted(soll - set(rahmen))] + [f"{n} steht nicht in bilder.json" for n in sorted(set(rahmen) - soll)]
    fehler += [f"raeume/{m.NAME}.json, {key}: {o['bild']}-{o['zustand']} gibt es nicht"
               for m in RAEUME for key, o in lies(f"raeume/{m.NAME}.json")["dinge"].items() if f"{o['bild']}-{o['zustand']}" not in rahmen]
    fehler += [f"{n}: ungerade Breite {im.width}" for n, im in rahmen.items() if im.width % 2]
    if fehler:
        raise SystemExit("Pfeifkonzert, Grafik passt nicht zu bilder.json:\n  " + "\n  ".join(fehler))


def packe(rahmen):
    """Reihenweise, hohe Bilder zuerst. Liefert Bild und Atlasdaten wie atlas.packe."""
    x = y = reihe = 0
    orte = {}
    for name in sorted(rahmen, key=lambda n: (-rahmen[n].height, n)):
        im = rahmen[name]
        if x + im.width > BREITE:
            x, y, reihe = 0, y + reihe + LUFT, 0
        orte[name] = (x, y)
        x += im.width + LUFT
        reihe = max(reihe, im.height)
    bogen = Image.new("RGBA", (BREITE, y + reihe))
    liste = {}
    for name in sorted(rahmen):
        im, (x, y) = rahmen[name], orte[name]
        bogen.paste(im, (x, y))
        groesse = {"w": im.width, "h": im.height}
        liste[name] = {"frame": {"x": x, "y": y, **groesse}, "rotated": False, "trimmed": False,
                       "spriteSourceSize": {"x": 0, "y": 0, **groesse}, "sourceSize": groesse}
    meta = {"image": "pfeifkonzert-dinge.png", "format": "RGBA8888", "size": {"w": bogen.width, "h": bogen.height},
            "scale": "1", "ausrichtung": "unten mittig"}
    return bogen, {"frames": liste, "meta": meta}


def baue(ziel):
    daten = lies("bilder.json")
    if daten["figuren"]["breite"] != FELD or daten["figuren"]["hoehe"] != FELD:
        raise SystemExit("Pfeifkonzert: Die Feldgröße der Figuren passt nicht zu bilder.json")
    for wer in ("muffin", "brownie"):
        figurenbogen(wer, daten["figuren"]["posen"]).save(ziel / f"pfeifkonzert-{wer}.png")
    rahmen = {}
    for modul in RAEUME:
        for name, im in modul.kulissen().items():
            im.convert("RGB").save(ziel / f"pfeifkonzert-{name}.png")
        rahmen.update(raumbilder(modul))
    pfeifkonzert_titel.titel().save(ziel / "pfeifkonzert-titel.png")
    pfeifkonzert_leiste.grund().convert("RGB").save(ziel / "pfeifkonzert-leiste.png")
    rahmen.update(pfeifkonzert_leiste.bilder(daten["leisten"]))
    pruefe(rahmen, daten)
    bild, atlas = packe(rahmen)
    bild.save(ziel / "pfeifkonzert-dinge.png")
    (ziel / "pfeifkonzert-dinge.json").write_text(als_json(atlas))
