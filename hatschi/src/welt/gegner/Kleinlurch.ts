import type { Spielfigur } from '../Spielfigur';
import type { Zufall } from '../typen';
import type { Welt } from '../Welt';
import { WERTE } from '../werte';
import { Lurch } from './Lurch';
import type { Oberlurch } from './Oberlurch';

const W = WERTE.oberlurch;

/** Ein abgeplatztes Stück Oberlurch. Fängt man es nicht bald, zieht es ihn heim, und er wächst wieder. */
export class Kleinlurch extends Lurch {
  frei = 0;
  /** Schwebt gerade heim */
  heim = false;

  constructor(nr: number, x: number, y: number, zufall: Zufall, readonly herr: Oberlurch) {
    super(nr, 'lurch', x, y, zufall);
    this.pause = 0;
  }

  protected override handle(welt: Welt, ziel: Spielfigur | undefined): void {
    this.frei++;
    const da = welt.gegner.includes(this.herr);
    if (!da || this.frei < W.heimNach) {
      this.heim = false;
      if (this.vy < 0 || !this.amBoden) this.x += this.vx * 0.5;
      return super.handle(welt, ziel);
    }
    if (!this.heim) welt.melde({ art: 'heimweh', x: this.x, y: this.y });
    this.heim = true;
    const dx = this.herr.x - this.x;
    const dy = this.herr.y - this.herr.hoehe / 2 - this.y;
    const weit = Math.max(1, Math.hypot(dx, dy));
    this.x += (dx / weit) * W.heimTempo;
    this.y += (dy / weit) * W.heimTempo;
    this.amBoden = false;
    if (weit < this.herr.halb) this.herr.nimmAuf(welt, this);
  }

  override brichAus(...ort: Parameters<Lurch['brichAus']>): void {
    super.brichAus(...ort);
    this.frei = 0;
  }
}
