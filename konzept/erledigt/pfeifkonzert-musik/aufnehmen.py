# /// script
# dependencies = ["playwright"]
# ///
"""Nimmt die Entwürfe aus klassisch/stuecke.json als MP3 auf, mit dem Klangerzeuger aus gemeinsam/ton: uv run aufnehmen.py [name ...]

Braucht npm install, Chrome oder Chromium und ffmpeg. Prüft vorher Taktlängen und Töne.
"""
import array
import base64
import json
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

HIER = Path(__file__).resolve().parent
WURZEL = HIER.parents[2]
STIMMEN = ("melodie", "begleitung", "bass", "schlagwerk")
KLASSISCH = "klassisch/"
FOLGE = "CDEFGAB"

# Name: (Stück, wie viele Klangstäbe hängen, Zusätze), hintereinander aufgenommen
AUFNAHMEN = {
    # „bis“ hört nach so vielen Takten auf, „stille“ hängt leere an
    "klassisch/1-donauwalzer": [("donauwalzer", 8, {})],
    "klassisch/2-donauwalzer-bleibt-stehen": [("donauwalzer", 8, {"bis": 7, "stille": 3})],
    "klassisch/3-donauwalzer-drei-toene": [("donauwalzer", 3, {"tempo": 126, "ohne": ["schlagwerk", "begleitung"]})],
    "klassisch/4-donauwalzer-fuenf-toene": [("donauwalzer", 5, {"tempo": 132, "ohne": ["schlagwerk"]})],
    "klassisch/5-donauwalzer-sieben-toene": [("donauwalzer", 7, {"tempo": 138, "ohne": ["schlagwerk"]})],
    "klassisch/6-paukenschlag-muffin": [("paukenschlag", 8, {})],
    "klassisch/7-paukenschlag-brownie": [("paukenschlag", 8, {"tempo": 66, "melodie": "puls", "schlagwerk": (["-:8"] * 3 + ["-:4 st:4"]) * 4})],
    "klassisch/8-diebische-elster": [("diebische-elster", 8, {})],
    "klassisch/9-schwanensee": [("schwanensee", 8, {})],
    "klassisch/10-wiegenlied-muffin": [("wiegenlied-muffin", 8, {}), ("wiegenlied-muffin", 8, {}), ("wiegenlied-muffin-schlaeft", 8, {})],
    "klassisch/11-wiegenlied-brownie": [("wiegenlied-brownie", 8, {}), ("wiegenlied-brownie", 8, {}), ("wiegenlied-brownie-schlaeft", 8, {})],
    "klassisch/12-komm-lieber-mai": [("komm-lieber-mai", 8, {})],
}


def pruefe(stuecke):
    for name, s in stuecke.items():
        for stimme in STIMMEN + (("klangstaebe",) if "klangstaebe" in s else ()):
            assert len(s[stimme]) == len(s["akkorde"]), f"{name}/{stimme}: {len(s[stimme])} Takte"
            for i, takt in enumerate(s[stimme], 1):
                laenge = sum(int(n.split(":")[1]) for n in takt.split())
                assert laenge == s["takt"], f"{name}/{stimme} Takt {i}: {laenge} statt {s['takt']}"
                assert stimme != "klangstaebe" or all(re.match(r"-|[A-G]5|C6", n) for n in takt.split()), f"{name} Takt {i}: kein Klangstab"


def mit_loechern(stueck, haengen, zusatz):
    """Wessen Klangstab fehlt, der pausiert."""
    da = {t for t in FOLGE[:haengen]}
    def takt(text):
        return " ".join(n if n[0] == "-" or (n[0] in da and (haengen == 8 or not n.startswith("C6"))) else "-:" + n.split(":")[1] for n in text.split())
    neu = {**stueck, **{s: [takt(t) for t in stueck[s]] for s in ("klangstaebe",) if s in stueck}}
    neu["tempo"] = zusatz.get("tempo", stueck["tempo"])
    neu["schlagwerk"] = zusatz.get("schlagwerk", stueck["schlagwerk"])
    if "melodie" in zusatz:
        neu["instrumente"] = {**stueck["instrumente"], "melodie": zusatz["melodie"]}
    for stimme in zusatz.get("ohne", []):
        neu[stimme] = [f"-:{stueck['takt']}"] * len(stueck[stimme])
    if "bis" in zusatz:
        for stimme in [s for s in (*STIMMEN, "klangstaebe") if s in neu]:
            neu[stimme] = neu[stimme][:zusatz["bis"]] + [f"-:{stueck['takt']}"] * zusatz["stille"]
        # Im letzten Takt antwortet keiner mehr, und die Uhr tickt nur noch einmal
        neu["klangstaebe"][zusatz["bis"] - 1] = f"-:{stueck['takt']}"
        neu["schlagwerk"][zusatz["bis"] - 1] = f"h:4 -:{stueck['takt'] - 4}"
    return neu


def mit_klangstaeben(stueck):
    """Der Klangerzeuger kennt drei Stimmen, die vierte läuft hier als zweites Stück daneben."""
    if "klangstaebe" not in stueck:
        return [stueck]
    still = [f"-:{stueck['takt']}"] * len(stueck["melodie"])
    klang = stueck["instrumente"]["klangstaebe"]
    return [stueck, {**stueck, "melodie": stueck["klangstaebe"], "begleitung": still, "bass": still, "schlagwerk": still,
                     "instrumente": {**stueck["instrumente"], "melodie": klang}}]


EINSTIEG = """
import { lesePartitur } from '%(ton)s/partitur';
import { Mischpult } from '%(ton)s/Mischpult';
const RATE = 32000;
(window as any).nimmAuf = async (stuecke: any[][], orchester: any) => {
  const teile = stuecke.map((stimmen) => {
    const alle = stimmen.map((s) => lesePartitur(s, orchester));
    return { dauer: alle[0].dauer, einsaetze: alle.flatMap((p) => p.einsaetze) };
  });
  const dauer = teile.reduce((summe, t) => summe + t.dauer, 0.1) + 1.2;
  const kontext = new OfflineAudioContext(1, Math.ceil(dauer * RATE), RATE);
  const pult = new Mischpult(kontext as any);
  let t0 = 0.1;
  for (const teil of teile) {
    for (const e of teil.einsaetze) e.spiele(kontext, pult.musik, t0 + e.zeit);
    t0 += teil.dauer;
  }
  const werte = (await kontext.startRendering()).getChannelData(0);
  const bytes = new Uint8Array(werte.buffer);
  let text = '';
  for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(text);
};
"""

BAUEN = """
import { build } from '%(vite)s';
await build({ configFile: false, root: '%(ort)s', logLevel: 'error', build: { outDir: '%(ort)s/aus', lib: { entry: '%(ort)s/einstieg.ts', formats: ['iife'], name: 'x', fileName: () => 'x.js' } } });
"""


def finde_vite():
    haupt = subprocess.run(["git", "worktree", "list", "--porcelain"], cwd=WURZEL, capture_output=True, text=True, check=True).stdout.split("\n")[0].removeprefix("worktree ")
    for ordner in (WURZEL, Path(haupt)):
        if (ordner / "node_modules/vite").exists():
            return ordner / "node_modules/vite/dist/node/index.js"
    sys.exit("Vite fehlt, zuerst npm install")


def main():
    klassisch = json.loads((HIER / KLASSISCH / "stuecke.json").read_text())
    pruefe(klassisch["stuecke"])
    haus = json.loads((WURZEL / "gemeinsam/daten/musik.json").read_text())
    orchester = {"instrumente": {**haus["instrumente"], **klassisch["instrumente"]},
                 "schlagwerk": {**haus["schlagwerk"], **klassisch["schlagwerk"]}}
    stuecke = klassisch["stuecke"]
    with tempfile.TemporaryDirectory() as ort, sync_playwright() as spiel:
        (Path(ort) / "einstieg.ts").write_text(EINSTIEG % {"ton": WURZEL / "gemeinsam/ton"})
        (Path(ort) / "bauen.mjs").write_text(BAUEN % {"vite": finde_vite(), "ort": ort})
        subprocess.run(["node", f"{ort}/bauen.mjs"], check=True)
        browser = spiel.chromium.launch(executable_path=shutil.which("google-chrome") or shutil.which("chromium"))
        seite = browser.new_page()
        seite.add_script_tag(path=f"{ort}/aus/x.js")
        for name in sys.argv[1:] or AUFNAHMEN:
            teile = [mit_klangstaeben(mit_loechern(stuecke[s], n, z)) for s, n, z in AUFNAHMEN[name]]
            roh = base64.b64decode(seite.evaluate("([s, o]) => nimmAuf(s, o)", [teile, orchester]))
            spitze = max(abs(w) for w in array.array("f", roh))
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "f32le", "-ar", "32000", "-ac", "1", "-i", "-",
                            "-af", f"volume={0.7 / spitze}", "-b:a", "40k", str(HIER / f"{name}.mp3")], input=roh, check=True)
            print(f"{name}.mp3  {len(roh) / 4 / 32000:.0f} s")
        browser.close()


if __name__ == "__main__":
    main()
