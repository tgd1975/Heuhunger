import { Karte } from './Karte';
import type { Kette } from './Kette';
import type { Lurch } from './Lurch';
import type { Spielfigur } from './Spielfigur';
import type { Blasenart, Wer } from './typen';
import { HOCH, WERTE } from './werte';

const W = WERTE.blase;

/** Eine Seifenblase, Mittelpunkt (x, y). Schießt erst waagrecht, dann treibt sie mit der Strömung. */
export class Blase {
  vx: number;
  vy = 0;
  r: number;
  alter = 0;
  fliegt = true;
  inhalt: Lurch[] = [];
  /** Zu zweit: die andere Figur steckt drin. */
  figur?: Spielfigur;
  /** Schritte bis zum Platzen, wenn eine Kette sie erfasst hat */
  zuendung?: number;
  kette?: Kette;
  seitFang = 0;
  weg = false;

  constructor(
    readonly nr: number,
    readonly wer: Wer,
    readonly art: Blasenart,
    public x: number,
    public y: number,
    blick: number,
  ) {
    this.r = W[art].radius;
    this.vx = blick * W[art].startTempo;
  }

  get leer(): boolean {
    return !this.inhalt.length && !this.figur;
  }

  get hatPlatz(): boolean {
    return !this.figur && this.inhalt.length < W[this.art].platz;
  }

  /** 0 bis 1: wie nah das Platzen oder Ausbrechen ist. */
  get unruhe(): number {
    const [rest, warnung] = this.leer
      ? [W.lebenszeit - this.alter, W.warnzeit]
      : [WERTE.gefangen.zeit - this.seitFang, WERTE.gefangen.warnzeit];
    return this.figur ? 0 : Math.max(0, 1 - rest / warnung);
  }

  bewege(karte: Karte): void {
    this.alter++;
    if (this.inhalt.length) this.seitFang++;
    if (this.fliegt) this.fliege(karte);
    else this.treibe(karte);
    this.x = Karte.klemmeX(this.x, this.r);
    const decke = WERTE.feld.groesse + this.r + W.deckenAbstand;
    if (this.y < decke && this.vy <= 0) this.y += Math.min(1, decke - this.y);
    if (this.y - this.r > HOCH) this.y -= HOCH + 2 * this.r;
  }

  private fliege(karte: Karte): void {
    this.x += this.vx;
    this.vx *= W[this.art].bremse;
    const vorne = Math.floor((this.x + Math.sign(this.vx) * this.r * 0.7) / WERTE.feld.groesse);
    const mauer = karte.fest(vorne, Math.floor(this.y / WERTE.feld.groesse));
    if (mauer) this.x -= this.vx / W[this.art].bremse;
    if (mauer || Math.abs(this.vx) < W.flugEndeTempo) this.fliegt = false;
    if (mauer) this.vx = 0;
  }

  private treibe(karte: Karte): void {
    const s = karte.stroemung(this.x, this.y);
    const zielX = s.x * W.seitTempo;
    const zielY = s.y * W.steigTempo + Math.sin(this.alter * W.schaukelTempo + this.nr) * W.schaukelWeite;
    this.vx += (zielX - this.vx) * W.traegheit;
    this.vy += (zielY - this.vy) * W.traegheit;
    this.x += this.vx;
    this.y += this.vy;
  }
}

/** Blasen drängen einander sanft auseinander. */
export function draengle(blasen: Blase[]): void {
  for (let i = 0; i < blasen.length; i++) {
    for (let j = i + 1; j < blasen.length; j++) {
      const a = blasen[i];
      const b = blasen[j];
      if (a.fliegt || b.fliegt) continue;
      const dx = b.x - a.x || 0.01 * (b.nr - a.nr);
      const dy = b.y - a.y;
      const weit = Math.hypot(dx, dy);
      const zuNah = a.r + b.r - weit;
      if (zuNah <= 0) continue;
      const schub = Math.min(1, zuNah * W.draengeln) / 2 / weit;
      a.x -= dx * schub;
      a.y -= dy * schub;
      b.x += dx * schub;
      b.y += dy * schub;
    }
  }
}
