import type { Blase } from '../blasen/Blase';
import type { Kette } from '../blasen/Kette';
import { Karte } from '../Karte';
import type { Spielfigur } from '../Spielfigur';
import type { Welt } from '../Welt';
import { WERTE } from '../werte';
import { Gegner } from './Gegner';

const W = WERTE.grosse;

/**
 * Grundlage für die ganz Großen: Blasen bleiben an festen Plätzen rundherum kleben.
 * Platzen sie, tut es ihm weh, in der Kette mit jedem Glied mehr.
 */
export abstract class Grosser extends Gegner {
  leben: number;
  readonly voll: number;
  /** Schritte, die er noch benommen ist. Dann tut er nichts und niemandem etwas. */
  benommen = 0;
  /** Wer an welchem Platz klebt */
  /** Auf dieser Höhe steht er. */
  protected readonly boden: number;
  private readonly plaetze: (Blase | undefined)[] = Array.from({ length: W.plaetze.anzahl });

  constructor(nr: number, x: number, y: number, werte: { breite: number; hoehe: number; leben: number; lebenZuZweit: number }, zuZweit: boolean) {
    super(nr, x, y);
    this.boden = y;
    this.halb = werte.breite / 2;
    this.hoehe = werte.hoehe;
    this.leben = this.voll = zuZweit ? werte.lebenZuZweit : werte.leben;
  }

  override get gross(): boolean {
    return true;
  }

  /** Höchstens zur Hälfte heil: Dann wird er flotter. */
  get wuetend(): boolean {
    return this.leben <= this.voll / 2;
  }

  override schritt(welt: Welt, ziel: Spielfigur | undefined): void {
    if (this.benommen > 0) this.benommen--;
    else super.schritt(welt, ziel);
    this.plaetze.forEach((b, i) => {
      if (!b) return;
      if (b.weg) this.plaetze[i] = undefined;
      else {
        Object.assign(b, this.platz(i, b.r));
        b.x = Karte.klemmeX(b.x, b.r);
      }
    });
  }

  override beruehrt(f: Spielfigur): boolean {
    if (this.benommen > 0) return false;
    return Math.abs(this.x - f.x) < this.halb - W.schmaler + f.halb && f.y > this.y - this.hoehe + W.schmaler && f.y - f.hoehe < this.y - 2;
  }

  /** Eine fliegende Blase trifft: am nächsten freien Platz kleben bleiben. */
  klebe(b: Blase): boolean {
    let bester = -1;
    let weite = Infinity;
    this.plaetze.forEach((belegt, i) => {
      if (belegt) return;
      const o = this.platz(i, b.r);
      const w = Math.hypot(o.x - b.x, o.y - b.y);
      if (w < weite) [bester, weite] = [i, w];
    });
    if (bester < 0) return false;
    this.plaetze[bester] = b;
    b.haftet = this;
    b.fliegt = false;
    b.alter = 0;
    b.vx = b.vy = 0;
    Object.assign(b, this.platz(bester, b.r));
    return true;
  }

  get kleben(): number {
    return this.plaetze.filter((b) => b && !b.weg).length;
  }

  verletze(welt: Welt, schaden: number, kette: Kette): void {
    if (this.leben <= 0) return;
    this.leben = Math.max(0, this.leben - schaden);
    kette.schaden += schaden;
    welt.fortschritt();
    welt.melde({ art: 'trifft', x: this.x, y: this.y - this.hoehe / 2, schaden, leben: this.leben });
    // Jeder Treffer lässt ihn kurz zusammenzucken.
    if (this.y >= this.boden) this.pause = W.zuckt;
    if (kette.schaden >= W.benommenAb) this.benommen = W.benommenZeit;
    if (this.leben === 0) this.besiegt(welt, kette);
    else this.beiTreffer(welt, kette, schaden);
  }

  /** Was ein Treffer sonst noch auslöst. */
  protected beiTreffer(_welt: Welt, _kette: Kette, _schaden: number): void {}

  /** So viel Gemüse kommt am Ende heraus. */
  protected get gemuese(): number {
    return W.gemuese;
  }

  /** Er ist hinüber: Alles, was noch herumläuft, und ein ganzer Berg Gemüse fliegt davon. */
  protected besiegt(welt: Welt, kette: Kette): void {
    welt.gutschreibe(kette.wer, W.siegpunkte);
    welt.melde({ art: 'besiegt', x: this.x, y: this.y - this.hoehe / 2, punkte: W.siegpunkte });
    welt.gegner.splice(welt.gegner.indexOf(this), 1);
    for (const b of this.plaetze) if (b && !b.weg) b.haftet = undefined;
    for (const g of [...welt.gegner]) if (!g.gefangen) welt.beute.schleudere(g, { x: g.x, y: g.y - 6 }, kette);
    for (let i = 0; i < this.gemuese; i++) welt.beute.streue(this.x + (i - this.gemuese / 2) * 3, this.y - this.hoehe / 2, i % W.gemueseSorten, kette);
  }

  private platz(i: number, r: number): { x: number; y: number } {
    return klebeplatz(this, i, r);
  }
}

/** Plätze im Bogen von der einen Seite über den Kopf zur anderen. */
export function klebeplatz(g: { x: number; y: number; halb: number; hoehe: number }, i: number, r: number): { x: number; y: number } {
  const { anzahl, von, bis } = W.plaetze;
  const w = ((von + ((bis - von) * i) / (anzahl - 1)) * Math.PI) / 180;
  return { x: g.x + Math.cos(w) * (g.halb + r * W.steht), y: g.y - g.hoehe / 2 - Math.sin(w) * (g.hoehe / 2 + r * W.steht) };
}
