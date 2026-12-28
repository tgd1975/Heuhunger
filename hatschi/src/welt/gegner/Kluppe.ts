import type { Karte } from '../Karte';
import type { Spielfigur } from '../Spielfigur';
import type { Welt } from '../Welt';
import { FELD, WERTE } from '../werte';
import { Gegner } from './Gegner';

const W = WERTE.gegner.kluppe;

/** Eine Wäscheklammer an der Leine: schnalzt auf den herunter, der unter ihr durchgeht, und zieht sich wieder hinauf. */
export class Kluppe extends Gegner {
  readonly art = 'kluppe';
  override halb = W.breite / 2;
  lage: 'haengt' | 'warnt' | 'faellt' | 'liegt' | 'steigt' = 'haengt';
  uhr = 0;
  readonly daheim: { x: number; y: number };

  constructor(nr: number, x: number, y: number) {
    super(nr, x, y + W.haengtTiefer);
    this.daheim = { x: this.x, y: this.y };
  }

  protected handle(welt: Welt): void {
    this.uhr++;
    switch (this.lage) {
      case 'haengt':
        if (this.uhr > W.ruhe && welt.figuren.some((f) => this.lauert(welt.karte, f))) {
          this.wechsle('warnt');
          welt.melde({ art: 'warnt', wen: this.art, x: this.x, y: this.y });
        }
        break;
      case 'warnt':
        if (this.uhr >= W.warnzeit) {
          this.wechsle('faellt');
          welt.melde({ art: 'schnalzt', x: this.x, y: this.y });
        }
        break;
      case 'faellt':
        this.falle(welt.karte);
        break;
      case 'liegt':
        if (this.uhr >= W.liegt) this.wechsle('steigt');
        break;
      case 'steigt':
        this.steige();
    }
  }

  override brichAus(x: number, y: number, karte: Karte): void {
    super.brichAus(x, y, karte);
    this.wechsle('steigt');
  }

  private wechsle(lage: Kluppe['lage']): void {
    this.lage = lage;
    this.uhr = 0;
  }

  /** Ist jemand darunter, und kein Brett dazwischen? */
  private lauert(karte: Karte, f: Spielfigur): boolean {
    return f.zustand === 'frei' && Math.abs(f.x - this.x) < W.lauertBreit && f.y > this.y && f.y <= this.boden(karte) + 1;
  }

  /** Die Höhe des ersten Bretts darunter. */
  private boden(karte: Karte): number {
    const s = Math.floor(this.x / FELD);
    for (let z = Math.floor(this.y / FELD) + 1; z < WERTE.feld.zeilen; z++) if (karte.traegt(s, z)) return z * FELD;
    return (WERTE.feld.zeilen - 1) * FELD;
  }

  private falle(karte: Karte): void {
    const boden = this.boden(karte);
    this.y = Math.min(boden, this.y + W.schnalzTempo * this.eile);
    if (this.y >= boden) this.wechsle('liegt');
  }

  private steige(): void {
    const dx = this.daheim.x - this.x;
    const dy = this.daheim.y - this.y;
    const weit = Math.hypot(dx, dy);
    const tempo = W.steigTempo * this.eile;
    if (weit <= tempo) {
      Object.assign(this, this.daheim);
      this.wechsle('haengt');
    } else {
      this.x += (dx / weit) * tempo;
      this.y += (dy / weit) * tempo;
    }
  }
}
