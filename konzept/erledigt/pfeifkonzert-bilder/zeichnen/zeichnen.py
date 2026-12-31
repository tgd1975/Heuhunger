"""Erzeugt die Entwurfsbilder zum Konzept Pfeifkonzert: python3 zeichnen.py [name ...]"""
import sys
from pathlib import Path
import dachboden
import haus
import heft
import keller_garten as kg
import sterne
import titel

ZIEL = Path(__file__).resolve().parents[1]
BILDER = {"titel": titel.titel, "leute": titel.leute,
          "kueche": haus.kueche, "vorzimmer": haus.vorzimmer, "stiege": haus.stiege,
          "keller": kg.keller, "keller-brownie": kg.keller_brownie, "garten-brownie": kg.garten_brownie, "garten-muffin": kg.garten_muffin,
          "dachboden": dachboden.dachboden, "dach": dachboden.dach_im_dach, "pfeifheft": heft.pfeifheft, "leiste-gamepad": heft.leiste_gamepad}


def main():
    for name in sys.argv[1:] or [*BILDER, "sterne"]:
        if name == "sterne":
            sterne.speichere(ZIEL / "sterne.gif")
            continue
        im = BILDER[name]().convert("RGB")
        im.resize((im.width * 3, im.height * 3), 0).save(ZIEL / f"{name}.png", optimize=True)


if __name__ == "__main__":
    main()
