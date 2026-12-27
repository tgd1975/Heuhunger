import type { Roboter } from './Dinge';
import type { Figurkoerper } from './Figurkoerper';
import { KACHEL, mitteX, trifft, unten } from './geometrie';
import type { Rechteck } from './typen';
import type { Welt } from './Welt';

export type Blickphase = 'ruhe' | 'warnung' | 'aktiv';

/** Saugroboter sowie Riesenfüße und Raubvogel. */
export class Gefahren {
  private uhr = 0;
  phase: Blickphase = 'ruhe';

  constructor(private readonly welt: Welt) {}

  schritt(dt: number): void {
    for (const r of this.welt.roboter) if (r.an) this.fahre(r, dt);
    this.blicke(dt);
  }

  /** 0 bis 1: wie weit die laufende Phase ist. */
  get fortschritt(): number {
    const g = this.welt.level.gefahr;
    return g ? Math.min(1, this.uhr / g[this.phase]) : 0;
  }

  private blicke(dt: number): void {
    const g = this.welt.level.gefahr;
    if (!g) return;
    this.uhr += dt;
    if (this.uhr >= g[this.phase]) {
      this.uhr = 0;
      this.phase = this.phase === 'ruhe' ? 'warnung' : this.phase === 'warnung' ? 'aktiv' : 'ruhe';
      this.welt.melde(`${g.art}_${this.phase}`, { x: g.von * KACHEL, y: 0, b: (g.bis - g.von) * KACHEL, h: 1 });
    }
    if (this.phase !== 'aktiv') return;
    for (const f of this.welt.figuren) {
      const spalte = mitteX(f) / KACHEL;
      if (f.gefangen === 0 && spalte >= g.von && spalte <= g.bis && !this.sicher(f)) this.welt.erwische(f, g.art);
    }
  }

  /** Unbemerkt ist, wer Deckung hat, gerade nicht gespielt wird oder still neben dem gedeckten Muffin sitzt. */
  sicher(f: Figurkoerper): boolean {
    if (f.deckung || (f !== this.welt.figur && !f.folgt)) return true;
    const m = this.welt.hole('muffin');
    return (
      f.wer === 'brownie' && m !== undefined && m.deckung && Math.abs(f.vx) < 1 && Math.abs(mitteX(m) - mitteX(f)) < 36 && Math.abs(unten(m) - unten(f)) < 8
    );
  }

  private fahre(r: Roboter, dt: number): void {
    const koeder = this.welt.brocken.find(
      (b) => !b.weg && b.werte.koeder && b.aufBoden && Math.abs(unten(b) - unten(r)) < 3 && Math.abs(mitteX(b) - mitteX(r)) < 40 * KACHEL && this.freieBahn(r, b),
    );
    if (koeder) {
      const abstand = mitteX(koeder) - mitteX(r);
      r.richtung = abstand > 0 ? 1 : -1;
      if (Math.abs(abstand) < (r.b + koeder.b) / 2 + 2) {
        if (r.saugt === 0) this.welt.melde('saugt', r);
        r.saugt += dt;
        if (r.saugt >= this.welt.daten.bewegung.roboterSaugt) {
          this.welt.bringeNach(koeder);
          r.saugt = 0;
        }
        this.fange(r);
        return;
      }
    }
    r.saugt = 0;
    const dx = r.richtung * this.welt.daten.bewegung.robotertempo * dt;
    const vorne: Rechteck = { x: dx > 0 ? r.x + r.b : r.x - 2, y: r.y, b: 2, h: r.h };
    const boden: Rechteck = { x: dx > 0 ? r.x + r.b - 4 : r.x, y: unten(r) + 1, b: 4, h: 4 };
    if (this.welt.physik.feste(undefined, vorne).length > 0 || this.welt.karte.feste(boden).length === 0) {
      r.richtung = r.richtung === 1 ? -1 : 1;
      return;
    }
    r.x += dx;
    this.welt.physik.trage(r, dx);
    this.fange(r);
  }

  private fange(r: Roboter): void {
    for (const f of this.welt.figuren) {
      if (f.gefangen === 0 && f.traeger !== r && unten(f) > r.y + 4 && trifft(f, r)) this.welt.erwische(f, 'roboter');
    }
  }

  private freieBahn(r: Roboter, ziel: Rechteck): boolean {
    const x1 = Math.min(mitteX(r), mitteX(ziel));
    const x2 = Math.max(mitteX(r), mitteX(ziel));
    return !this.welt.karte.feste({ x: x1, y: r.y, b: x2 - x1, h: r.h - 1 }).some((s) => trifft(s, { x: x1, y: r.y, b: x2 - x1, h: r.h - 1 }));
  }
}
