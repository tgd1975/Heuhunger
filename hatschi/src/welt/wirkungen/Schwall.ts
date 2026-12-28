import type { Grosser } from '../gegner/Grosser';
import type { Ort } from '../Karte';
import { bewegeX, bewegeY, laufeUm, type Koerper } from '../koerper';
import { WERTE } from '../werte';
import { Wirkung } from './Wirkung';

const W = WERTE.wasser;

/** Das Wasser aus der Blase: fällt, rinnt über Bretter, stürzt über Kanten und spült mit, was im Weg steht. */
export class Schwall extends Wirkung implements Koerper {
  readonly durch = 'wasser';
  vx = 0;
  vy = 0;
  readonly halb = 4;
  readonly hoehe = 7;
  amBoden = false;
  richtung: 1 | -1 = this.kette.richtung;
  /** Wo das Wasser zuletzt war, das Neueste vorn */
  readonly spur: Ort[] = [];
  private gewendet = 0;
  private schongetroffen = false;

  schritt(): void {
    if (this.vorbei) return;
    this.alter++;
    this.vx = this.amBoden ? this.richtung * W.tempo : 0;
    this.vy = Math.min(W.fallTempo, this.vy + W.schwerkraft);
    if (bewegeX(this, this.welt.karte)) {
      this.richtung = -this.richtung as 1 | -1;
      this.gewendet++;
    }
    bewegeY(this, this.welt.karte);
    laufeUm(this);
    this.spur.unshift({ x: this.x, y: this.y });
    this.spur.length = Math.min(this.spur.length, W.laenge);
    this.spuele();
    this.beute.forEach((b, i) => (b.ort = this.spur[Math.min(this.spur.length - 1, 3 + i * 5)]));
    if (this.alter >= W.zeit || this.gewendet > W.wendet) this.beende();
  }

  private spuele(): void {
    const { welt } = this;
    for (const g of welt.gegner) {
      const breit = W.greift + (g.gross ? g.halb - 6 : 0);
      if (g.gefangen || Math.abs(g.x - this.x) > breit || g.y < this.y - W.greift || g.y - g.hoehe > this.y + 2) continue;
      if (!g.gross) this.trageMit(g);
      else if (!this.schongetroffen) {
        this.schongetroffen = true;
        (g as Grosser).verletze(welt, WERTE.grosse.schadenBesuch, this.kette);
      }
    }
    // Figuren rutschen harmlos ein Stück mit.
    for (const f of welt.figuren) {
      if (f.zustand !== 'frei' || !f.amBoden || !this.spur.some((o) => Math.abs(o.x - f.x) < 6 && Math.abs(o.y - f.y) < 3)) continue;
      welt.schiebe(f, this.richtung * W.schiebt);
    }
  }
}
