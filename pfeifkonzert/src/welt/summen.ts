import WERTE from '../../daten/werte.json';
import type { Summquelle } from '../raeume/typen';
import type { Welt } from './Welt';

const JE_TON = Math.round(WERTE.summen.je_ton * 60);
const PAUSE = Math.round(WERTE.summen.pause * 60);
const STEHEN = Math.round(WERTE.summen.stehen * 60);

/** Bleibt man neben etwas stehen, das summt, summt es langsam vor. Nach einem Durchgang steht es im Heft. */
export class Vorsummen {
  /** gerade summende Quelle */
  quelle?: Summquelle;
  private seit = 0;
  private bei = 0;
  private ruhe = 0;

  constructor(private readonly w: Welt) {}

  /** Selbst gepfiffen: von vorn warten */
  stoere(): void {
    this.ruhe = -STEHEN;
    this.seit = 0;
    this.quelle = undefined;
  }

  aus(): void {
    this.ruhe = 0;
    this.seit = 0;
    this.quelle = undefined;
  }

  /** Welcher Ton der Melodie gerade klingt, -1 in den Pausen */
  get nr(): number {
    return this.quelle && this.seit >= 0 && this.seit < 4 * JE_TON ? Math.floor(this.seit / JE_TON) : -1;
  }

  /** Der Klangstab, der mitleuchtet */
  get ton(): number | undefined {
    const nr = this.nr;
    return nr < 0 ? undefined : this.w.melodien[this.quelle!.paar][nr];
  }

  schritt(): void {
    const w = this.w;
    if (w.laeuftSzene || w.wartetAufWeiter) return this.aus();
    if (w.x !== this.bei) {
      this.bei = w.x;
      return this.aus();
    }
    const abstand = (q: Summquelle) => Math.abs(w.x - q.x) - (q.weit ?? 0);
    const quelle = w.raum
      .summen?.(w)
      .filter((q) => abstand(q) <= WERTE.reichweite)
      .sort((a, b) => abstand(a) - abstand(b))[0];
    if (!quelle) return this.aus();
    if (++this.ruhe < STEHEN) return;
    if (this.quelle?.paar !== quelle.paar) this.seit = 0;
    else this.seit++;
    this.quelle = quelle;
    if (this.seit < 4 * JE_TON && this.seit % JE_TON === 0) w.ereignis({ art: 'summ', nr: w.melodien[quelle.paar][this.seit / JE_TON] });
    if (this.seit === 4 * JE_TON && w.hatHeft) w.lerne(quelle.paar);
    if (this.seit >= 4 * JE_TON + PAUSE) this.seit = -1;
  }
}
