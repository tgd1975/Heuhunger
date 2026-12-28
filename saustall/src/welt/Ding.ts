import type { Sorte, Wer } from './typen';
import { DINGE, WERTE } from './werte';

const { fall: F, wurf, abprall, miteinander, zimmer } = WERTE;
let nummer = 0;

export type Lage = 'wackelt' | 'faellt' | 'fliegt' | 'liegt';

/** Etwas, das vom Bett fällt, geworfen wird oder herumliegt. y ist die Unterkante. */
export class Ding {
  readonly nr = ++nummer;
  readonly sorte: Sorte;
  lage: Lage = 'wackelt';
  y = zimmer.kante;
  vx = 0;
  vy = 0;
  /** Schritte in der jetzigen Lage */
  zeit = 0;
  /** So lange fängt es niemand, etwa gleich nach dem Werfen. */
  sperre = 0;
  /** Wer es geworfen hat, solange es seither nirgends angestoßen ist */
  werfer?: Wer;
  /** Wurde schon einmal zugeworfen und gefangen */
  doppelt = false;
  /** Am Boden: in welche Richtung es gerade davonläuft */
  laeuft: -1 | 0 | 1 = 0;
  private mitte: number;
  private gehopst = false;

  constructor(
    readonly was: string,
    public x: number,
    private seite: 1 | -1,
    private readonly von: number,
    private readonly bis: number,
  ) {
    this.sorte = DINGE[was].sorte;
    this.mitte = x;
  }

  get inDerLuft(): boolean {
    return this.lage === 'faellt' || this.lage === 'fliegt';
  }

  /** Von einem Punkt aus in hohem Bogen. Der Zuwurf miteinander geht viel weiter. */
  wirf(x: number, y: number, seite: number, art: 'wurf' | 'zuwurf' | 'abprall'): void {
    const w = { wurf, zuwurf: miteinander.wurf, abprall }[art];
    if (art === 'abprall') this.werfer = undefined;
    // Zugeworfen bleibt der Bogen unter dem oberen Bett, auch mit vollem Korb oder aus dem Sprung.
    const platz = Math.max(0, y - miteinander.wurf.gipfel);
    const hoch = art === 'zuwurf' ? Math.min(w.hoch, Math.sqrt(2 * F.schwerkraft * platz)) : w.hoch;
    Object.assign(this, { x, y, vx: seite * w.seite, vy: -hoch, sperre: w.sperre, lage: 'fliegt', zeit: 0 });
  }

  /**
   * Aus dem umgekippten Korb: Es fliegt so, dass es etwa `weit` Pixel daneben landet. Spielzeug hupft dabei nicht
   * noch einmal, und zugeworfen ist es nicht mehr.
   */
  kippe(x: number, y: number, weit: number): void {
    const { hoch, sperre } = WERTE.kippen;
    const dauer = (hoch + Math.sqrt(hoch * hoch + 2 * F.schwerkraft * (zimmer.boden - y))) / F.schwerkraft;
    this.werfer = undefined;
    this.gehopst = true;
    Object.assign(this, { x, y, vx: weit / dauer, vy: -hoch, sperre, lage: 'fliegt', zeit: 0 });
  }

  get lebt(): boolean {
    return !!DINGE[this.was].lebt;
  }

  /** Aus dem Korb gehupft, im Bogen zur Seite. */
  hupf(x: number, y: number, seite: -1 | 1): void {
    const { hopser, seite: weit, sperre } = WERTE.einzelsocke;
    this.werfer = undefined;
    Object.assign(this, { x, y, vx: seite * weit, vy: -hopser, sperre, lage: 'fliegt', zeit: 0 });
  }

  /** Liegt sie und kommt ihr jemand zu nah, läuft sie weg. An der Wand ist Schluss. */
  fliehe(vor: number[]): void {
    this.laeuft = 0;
    if (this.lage !== 'liegt' || !vor.length) return;
    const nah = vor.reduce((a, b) => (Math.abs(b - this.x) < Math.abs(a - this.x) ? b : a));
    if (Math.abs(this.x - nah) >= WERTE.einzelsocke.scheu) return;
    const weg = this.x > nah || (this.x === nah && this.x < (this.von + this.bis) / 2) ? 1 : -1;
    const x = Math.max(this.von, Math.min(this.bis, this.x + weg * WERTE.einzelsocke.tempo));
    if (x !== this.x) this.laeuft = weg;
    this.x = x;
  }

  /** Liefert true, wenn es gerade liegen geblieben ist. */
  schritt(): boolean {
    this.zeit++;
    if (this.sperre > 0) this.sperre--;
    if (this.lage === 'liegt') return false;
    if (this.lage === 'wackelt') {
      if (this.zeit >= F.wackelt) this.wechsle('faellt');
      return false;
    }
    if (this.lage === 'fliegt') this.fliege();
    else this.falle();
    this.x = Math.max(this.von, Math.min(this.bis, this.x));
    if (this.y < zimmer.boden) return false;
    this.y = zimmer.boden;
    this.werfer = undefined;
    if (DINGE[this.was].fall === 'springt' && !this.gehopst) {
      this.gehopst = true;
      this.wechsle('fliegt');
      this.vx = this.seite * F.springt.seite;
      this.vy = -F.springt.hopser;
      return false;
    }
    this.wechsle('liegt');
    return true;
  }

  private wechsle(lage: Lage): void {
    this.lage = lage;
    this.zeit = 0;
    this.vx = this.vy = 0;
  }

  private fliege(): void {
    this.vy += F.schwerkraft;
    this.x += this.vx;
    this.y += this.vy;
  }

  private falle(): void {
    const art = DINGE[this.was].fall;
    this.vy = F[art].tempo;
    this.y += this.vy;
    if (art === 'pendelt') this.x = this.mitte + this.seite * F.pendelt.weite * Math.sin(this.zeit * F.pendelt.takt);
    if (art === 'segelt') {
      if ((this.x <= this.von && this.seite < 0) || (this.x >= this.bis && this.seite > 0)) this.seite = this.seite > 0 ? -1 : 1;
      this.x += this.seite * F.segelt.seite;
    }
  }
}
