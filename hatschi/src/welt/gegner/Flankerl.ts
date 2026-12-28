import type { Karte } from '../Karte';
import type { Welt } from '../Welt';
import { FELD, WERTE } from '../werte';
import { Gegner } from './Gegner';

const W = WERTE.gegner.flankerl;

/** Eine Fluse in der Luft: fliegt schräg und prallt überall ab, auch von unten an Brettern. */
export class Flankerl extends Gegner {
  readonly art = 'flankerl';
  override halb = W.breite / 2;
  override hoehe = W.hoehe;
  override amBoden = false;
  private hinauf: 1 | -1;

  constructor(nr: number, x: number, y: number) {
    super(nr, x, y - FELD / 2);
    this.hinauf = nr % 2 ? 1 : -1;
  }

  protected handle({ karte }: Welt): void {
    this.vx = this.richtung * W.tempo[0] * this.eile;
    this.vy = this.hinauf * W.tempo[1] * this.eile;
    if (this.dicht(karte, this.x + this.vx, this.y)) this.richtung = -this.richtung as 1 | -1;
    else this.x += this.vx;
    if (this.dicht(karte, this.x, this.y + this.vy)) this.hinauf = -this.hinauf as 1 | -1;
    else this.y += this.vy;
  }

  /** Aus einem Brett heraus könnte es nirgends hin, also zuerst ein freies Plätzchen suchen. */
  override brichAus(x: number, y: number, karte: Karte): void {
    super.brichAus(x, y, karte);
    for (let weit = 0; weit < 60; weit += 2) {
      const frei = [[0, weit], [0, -weit], [weit, 0], [-weit, 0]].find(([dx, dy]) => !this.dicht(karte, this.x + dx, this.y + dy));
      if (!frei) continue;
      this.x += frei[0];
      this.y += frei[1];
      return;
    }
  }

  /** Auch Löcher in Boden und Decke sind für Flusen zu. */
  private dicht(karte: Karte, x: number, y: number): boolean {
    const [oben, unten] = [Math.floor((y - this.hoehe) / FELD), Math.floor((y - 0.01) / FELD)];
    if (oben <= 0 || unten >= WERTE.feld.zeilen - 1) return true;
    for (let z = oben; z <= unten; z++) {
      for (let s = Math.floor((x - this.halb) / FELD); s <= Math.floor((x + this.halb - 0.01) / FELD); s++) if (karte.traegt(s, z)) return true;
    }
    return false;
  }
}
