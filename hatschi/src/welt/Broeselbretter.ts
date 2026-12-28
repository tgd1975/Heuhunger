import type { Welt } from './Welt';
import { FELD, WERTE } from './werte';

const W = WERTE.broesel;

export interface Broeselstueck {
  spalte: number;
  zeile: number;
  lage: 'ganz' | 'knirscht' | 'weg';
  uhr: number;
}

/** Bretter aus altem Keks: Steht wer drauf, knirschen sie, brechen weg und wachsen nach einer Weile nach. */
export class Broeselbretter {
  readonly stuecke: Broeselstueck[];

  constructor(private readonly welt: Welt) {
    this.stuecke = welt.karte.orte('%').map((o) => ({ spalte: Math.floor(o.x / FELD), zeile: o.y / FELD - 1, lage: 'ganz', uhr: 0 }));
  }

  schritt(): void {
    const { welt } = this;
    for (const s of this.stuecke) {
      if (s.lage !== 'ganz') s.uhr++;
      if (s.lage === 'ganz' && this.betreten(s)) {
        s.lage = 'knirscht';
        s.uhr = 0;
        welt.melde({ art: 'knirscht', x: (s.spalte + 0.5) * FELD, y: s.zeile * FELD });
      } else if (s.lage === 'knirscht' && s.uhr >= W.haelt) {
        s.lage = 'weg';
        s.uhr = 0;
        welt.karte.weg.add(`${s.spalte}/${s.zeile}`);
        welt.melde({ art: 'broeselt', x: (s.spalte + 0.5) * FELD, y: s.zeile * FELD });
      } else if (s.lage === 'weg' && s.uhr >= W.fehlt) {
        s.lage = 'ganz';
        s.uhr = 0;
        welt.karte.weg.delete(`${s.spalte}/${s.zeile}`);
      }
    }
  }

  private betreten({ spalte, zeile }: Broeselstueck): boolean {
    const mitte = (spalte + 0.5) * FELD;
    return this.welt.figuren.some((f) => f.zustand === 'frei' && f.amBoden && f.y === zeile * FELD && Math.abs(f.x - mitte) < f.halb + FELD / 2);
  }
}
