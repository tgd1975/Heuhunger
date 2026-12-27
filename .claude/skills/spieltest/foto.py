"""Öffnet das Spiel, drückt Tasten und macht ein Bild. Braucht Playwright für Python und Chrome oder Chromium.

foto.py <Adresse> <Bild.png> [--level 2-2] [--szene karte] [--tasten "ArrowRight:800 Space:300"] [--groesse 1280x720] [--touch]
Tasten nacheinander, die Zahl ist die Dauer in Millisekunden. Mehrere zugleich mit +: "ArrowRight+Space:400".
"""
import argparse
import shutil
from urllib.parse import urlencode
from playwright.sync_api import sync_playwright

p = argparse.ArgumentParser()
p.add_argument("adresse")
p.add_argument("bild")
p.add_argument("--level")
p.add_argument("--szene")
p.add_argument("--tasten", default="")
p.add_argument("--groesse", default="1280x720")
p.add_argument("--touch", action="store_true")
a = p.parse_args()

breite, hoehe = map(int, a.groesse.split("x"))
wunsch = {"frei": 1, **({"level": a.level} if a.level else {}), **({"szene": a.szene} if a.szene else {})}
chrome = shutil.which("google-chrome") or shutil.which("chromium")
fehler = []

with sync_playwright() as spiel:
    browser = spiel.chromium.launch(
        executable_path=chrome,
        args=["--no-proxy-server", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    )
    seite = browser.new_context(viewport={"width": breite, "height": hoehe}, has_touch=a.touch, is_mobile=a.touch).new_page()
    seite.on("pageerror", lambda e: fehler.append(str(e)))
    seite.on("console", lambda m: m.type == "error" and fehler.append(m.text))
    seite.goto(f"{a.adresse.rstrip('/')}/?{urlencode(wunsch)}")
    ziel = "level" if a.level else a.szene or "start"
    seite.wait_for_function("name => window.heuhunger?.spiel.scene.isActive(name)", arg=ziel, timeout=30000)
    seite.wait_for_timeout(500)
    for schritt in a.tasten.split():
        tasten, dauer = schritt.rsplit(":", 1)
        for t in tasten.split("+"):
            seite.keyboard.down(t)
        seite.wait_for_timeout(int(dauer))
        for t in tasten.split("+"):
            seite.keyboard.up(t)
    seite.screenshot(path=a.bild)
    if a.level:
        print(seite.evaluate("(({ figur, erwischt, fertig }) => ({ wer: figur.wer, spalte: +(figur.x / 16).toFixed(1), erwischt, fertig }))(heuhunger.welt)"))
    browser.close()

print("Fehler:", *fehler, sep="\n  ") if fehler else print("Keine Fehler in der Seite")
