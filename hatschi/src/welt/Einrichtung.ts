import { Broeselbretter } from './Broeselbretter';
import type { Koerper } from './koerper';
import { Lurch } from './gegner/Lurch';
import type { Welt } from './Welt';
import { FELD, WERTE } from './werte';

const F = WERTE.federn;

/** Was im Zimmer selbst etwas tut: Federn, Bröselbretter und Strömungen, die sich umdrehen. */
export class Einrichtung {
  readonly broesel: Broeselbretter;
  /** Sprungfedern mit der Zeit, die sie noch nachschwingen */
  readonly federn: { x: number; y: number; schwingt: number }[];
  /** Schritte bis zum nächsten Umschwung, oder keiner */
  bisUmschwung?: number;

  constructor(private readonly welt: Welt) {
    this.broesel = new Broeselbretter(welt);
    this.federn = welt.karte.orte('F').map(({ x, y }) => ({ x, y, schwingt: 0 }));
    this.bisUmschwung = welt.karte.daten.umschwungAlle;
  }

  schritt(): void {
    const { welt } = this;
    this.broesel.schritt();
    for (const f of this.federn) {
      if (f.schwingt > 0) f.schwingt--;
      for (const figur of welt.figuren) {
        if (figur.zustand !== 'frei' || !liegtAuf(figur, f)) continue;
        figur.schleudere(F.tempo);
        this.schnelle(f);
      }
      // Lurche fliegen auch, nur nicht ganz so hoch.
      for (const g of welt.gegner) {
        if (!(g instanceof Lurch) || g.gefangen || !liegtAuf(g, f)) continue;
        g.vy = -F.tempoLurch;
        this.schnelle(f);
      }
    }
    this.schwingeUm();
  }

  private schnelle(f: { x: number; y: number; schwingt: number }): void {
    f.schwingt = F.schwingt;
    this.welt.melde({ art: 'federt', x: f.x, y: f.y });
  }

  private schwingeUm(): void {
    const { welt } = this;
    if (this.bisUmschwung === undefined) return;
    this.bisUmschwung--;
    if (this.bisUmschwung === WERTE.umschwung.warnzeit) welt.melde({ art: 'umschwung', jetzt: false });
    if (this.bisUmschwung > 0) return;
    welt.karte.andersherum = !welt.karte.andersherum;
    this.bisUmschwung = welt.karte.daten.umschwungAlle;
    welt.melde({ art: 'umschwung', jetzt: true });
  }
}

const liegtAuf = (k: Koerper, f: { x: number; y: number }): boolean => k.amBoden && Math.abs(k.y - f.y) < FELD / 2 && Math.abs(k.x - f.x) < F.halb + k.halb / 2;
