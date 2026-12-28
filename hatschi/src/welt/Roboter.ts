import type { Blase } from './blasen/Blase';
import type { Spielfigur } from './Spielfigur';
import { BREIT, WERTE } from './werte';

const W = WERTE.roboter;

/** Kommt, wenn man trödelt: nicht zu fangen, fliegt durch alles durch und saugt leere Blasen ein. */
export class Roboter {
  x = BREIT / 2;
  y = -12;
  alter = 0;
  blick: 1 | -1 = 1;

  schritt(figuren: Spielfigur[], blasen: Blase[], verschluckt: (b: Blase) => void): void {
    this.alter++;
    const ziel = figuren.filter((f) => f.spielt).sort((a, b) => this.weitZu(a.x, a.mitteY) - this.weitZu(b.x, b.mitteY))[0];
    if (ziel) {
      const tempo = Math.min(W.hoechstTempo, W.tempo + this.alter * W.schneller);
      const weit = Math.max(1, this.weitZu(ziel.x, ziel.mitteY));
      this.x += ((ziel.x - this.x) / weit) * tempo;
      this.y += ((ziel.mitteY - this.y) / weit) * tempo;
      if (Math.abs(ziel.x - this.x) > 2) this.blick = ziel.x < this.x ? -1 : 1;
    }
    for (const b of blasen) {
      const weit = this.weitZu(b.x, b.y);
      if (!b.leer || b.istBesuch || b.haftet || weit > W.saugWeite) continue;
      b.x += ((this.x - b.x) / Math.max(1, weit)) * W.saugTempo;
      b.y += ((this.y - b.y) / Math.max(1, weit)) * W.saugTempo;
      if (weit < W.schluckWeite) verschluckt(b);
    }
  }

  beruehrt(f: Spielfigur): boolean {
    return this.weitZu(f.x, f.mitteY) < W.beruehrung;
  }

  private weitZu(x: number, y: number): number {
    return Math.hypot(x - this.x, y - this.y);
  }
}
