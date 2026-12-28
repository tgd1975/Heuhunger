import type { Spielfigur } from '../Spielfigur';
import { WERTE } from '../werte';
import { Stoerer } from './Stoerer';

const { polster: P, korb: K, zimmer } = WERTE;

/** Ein Polster: wackelt an der Bettkante, fällt breit und schwer und wird am Boden zu Federn. */
export class Polster extends Stoerer {
  readonly art = 'polster';

  constructor(x: number) {
    super(x, zimmer.kante);
  }

  get unterwegs(): boolean {
    return this.zeit > P.vorwarnung;
  }

  get weg(): boolean {
    return this.y >= zimmer.boden;
  }

  override schritt(): void {
    super.schritt();
    if (this.unterwegs) this.y = Math.min(zimmer.boden, this.y + P.tempo);
  }

  /** Breit genug für Korb und Körper: von oben auf den Stapel oder von der Seite dagegen. */
  trifft(f: Spielfigur): boolean {
    return this.unterwegs && Math.abs(this.x - f.x) <= P.halb + P.figurHalb && this.y >= f.fangY - K.fensterOben && this.y - P.hoehe <= f.y;
  }
}
