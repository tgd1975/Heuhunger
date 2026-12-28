import type { Ding } from '../Ding';
import type { Spielfigur } from '../Spielfigur';
import { WERTE } from '../werte';
import { Stoerer } from './Stoerer';

const { sauger: S, zimmer } = WERTE;

/** Der Saugroboter: wartet kurz am Rand, fährt einmal durch und nimmt mit, was liegt. */
export class Sauger extends Stoerer {
  readonly art = 'sauger';
  readonly richtung: 1 | -1;
  /** Wie viele Dinge er auf dieser Fahrt schon hat */
  private satt = 0;
  /** Wer in dieser Fahrt schon darübergesprungen ist */
  readonly drueber = new Set<Spielfigur>();
  /** Was er selbst aus einem Korb geworfen hat, lässt er auf dieser Fahrt liegen: Umkippen kostet nur Zeit. */
  readonly verschont = new Set<Ding>();

  constructor(
    von: number,
    private readonly bis: number,
  ) {
    super(von, zimmer.boden);
    this.richtung = bis > von ? 1 : -1;
  }

  get unterwegs(): boolean {
    return this.zeit > S.vorwarnung;
  }

  get weg(): boolean {
    return (this.x - this.bis) * this.richtung >= 0;
  }

  override schritt(): void {
    super.schritt();
    if (this.unterwegs) this.x += this.richtung * S.tempo;
  }

  /** Ist er gerade unter der Figur durch? */
  unter(f: Spielfigur): boolean {
    return this.unterwegs && Math.abs(this.x - f.x) <= S.halb;
  }

  /** Er ist flach: Erwischt wird nur, wer dabei kaum vom Boden weg ist. */
  trifft(f: Spielfigur): boolean {
    return this.unter(f) && zimmer.boden - f.y < S.hoehe;
  }

  /** Liegt das in seinem Weg, und hat er noch Platz? Dann zählt es als geschluckt. */
  schluckt(d: Ding): boolean {
    if (!this.unterwegs || this.satt >= S.schluckt || d.lage !== 'liegt' || Math.abs(d.x - this.x) > S.halb || this.verschont.has(d)) return false;
    this.satt++;
    return true;
  }
}
