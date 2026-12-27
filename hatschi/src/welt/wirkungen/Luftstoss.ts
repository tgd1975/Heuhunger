import type { Grosser } from '../gegner/Grosser';
import { Karte } from '../Karte';
import { BREIT, FELD, WERTE } from '../werte';
import { Wirkung } from './Wirkung';

const W = WERTE.wind;

/** Der Luftstoß aus der Föhnblase: fegt auf ihrer Höhe zur Seite und drückt alle an die Wand. */
export class Luftstoss extends Wirkung {
  readonly durch = 'wind';
  readonly richtung = this.kette.richtung;
  readonly vonX = this.x;
  private schongetroffen = false;

  schritt(): void {
    if (this.vorbei) return;
    this.alter++;
    const { welt } = this;
    this.x += this.richtung * W.tempo;
    for (const g of welt.gegner) {
      if (g.gefangen || !this.inReihe(g.y - g.hoehe / 2, g.hoehe / 2) || !this.erreicht(g.x, g.halb)) continue;
      if (!g.gross) this.trageMit(g);
      else if (!this.schongetroffen) {
        this.schongetroffen = true;
        (g as Grosser).verletze(welt, WERTE.grosse.schadenBesuch, this.kette);
      }
    }
    this.beute.forEach((b, i) => {
      b.ort.x = this.x - this.richtung * (4 + (i % 4) * 7);
      b.ort.y += (this.y + 6 - b.ort.y) * 0.2;
    });
    for (const b of welt.bad.blasen) if (!b.haftet && !b.fliegt && this.inReihe(b.y, b.r / 2) && this.erreicht(b.x, b.r)) b.x = Karte.klemmeX(b.x + this.richtung * W.tempo, b.r);
    for (const f of welt.figuren) if (f.zustand === 'frei' && this.inReihe(f.mitteY, 4) && this.erreicht(f.x, 8)) welt.schiebe(f, this.richtung * W.schiebt);
    if (this.x < FELD + 6 || this.x > BREIT - FELD - 6 || welt.karte.fest(Math.floor(this.x / FELD), Math.floor(this.y / FELD))) this.beende();
  }

  private inReihe(y: number, halb: number): boolean {
    return Math.abs(y - this.y) < W.halbeHoehe + halb;
  }

  /** Gleich hinter der Front, aber nicht hinter der geplatzten Blase. */
  private erreicht(x: number, halb: number): boolean {
    const hinter = (this.x - x) * this.richtung;
    return hinter > -halb && hinter < W.tiefe && (x - this.vonX) * this.richtung > -halb - 8;
  }
}
