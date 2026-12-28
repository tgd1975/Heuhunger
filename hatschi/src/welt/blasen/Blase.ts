import { Karte, type Ort } from '../Karte';
import type { Gegner } from '../gegner/Gegner';
import type { Grosser } from '../gegner/Grosser';
import type { Spielfigur } from '../Spielfigur';
import type { Blasenart, Blasensorte, Wer } from '../typen';
import { HOCH, WERTE } from '../werte';
import type { Kette } from './Kette';

const W = WERTE.blase;
const BESUCH = WERTE.besucher;

/** Eine Seifenblase, Mittelpunkt (x, y). Schießt erst waagrecht, dann treibt sie mit der Strömung. */
export class Blase {
  vx: number;
  vy = 0;
  r: number;
  alter = 0;
  fliegt = true;
  /** So viele Gegner passen hinein. */
  platz: number;
  inhalt: Gegner[] = [];
  /** Zu zweit: die andere Figur steckt drin. */
  figur?: Spielfigur;
  /** Schritte bis zum Platzen, wenn eine Kette sie erfasst hat */
  zuendung?: number;
  kette?: Kette;
  seitFang = 0;
  /** So lange hält sie jemanden fest. */
  haelt: number = WERTE.gefangen.zeit;
  weg = false;
  /** Von selbst hereingeschwebt oder geniest */
  sorte: Blasensorte = 'nies';
  /** Bei Buchstabenblasen: H, E oder U */
  zeichen?: string;
  /** Hierhin schwebt ein Besucher und bleibt dann dort. */
  zielort?: Ort;
  /** Klebt an einem der Großen */
  haftet?: Grosser;

  constructor(
    readonly nr: number,
    readonly wer: Wer | undefined,
    readonly art: Blasenart,
    public x: number,
    public y: number,
    blick: number,
  ) {
    this.r = W[art].radius;
    this.platz = W[art].platz;
    this.vx = blick * W[art].startTempo;
  }

  /** Kommt von selbst herein: Wasser, Föhn, Buchstabe oder Hilfe. */
  static besuch(nr: number, sorte: Blasensorte, von: Ort, zielort?: Ort, zeichen?: string): Blase {
    const b = new Blase(nr, undefined, 'gross', von.x, von.y, 0);
    return Object.assign(b, { sorte, zielort, zeichen, fliegt: false, platz: 0 });
  }

  get istBesuch(): boolean {
    return this.sorte !== 'nies';
  }

  /** Wann sie leer von selbst platzt. */
  get lebenszeit(): number {
    return this.istBesuch ? BESUCH.lebenszeit : this.haftet ? WERTE.grosse.klebeZeit : W.lebenszeit;
  }

  get leer(): boolean {
    return !this.inhalt.length && !this.figur;
  }

  get hatPlatz(): boolean {
    return !this.figur && this.inhalt.length < this.platz;
  }

  /** 0 bis 1: wie nah das Platzen oder Ausbrechen ist. */
  get unruhe(): number {
    const [rest, warnung] = this.leer
      ? [this.lebenszeit - this.alter, W.warnzeit]
      : [this.haelt - this.seitFang, WERTE.gefangen.warnzeit];
    return this.figur ? 0 : Math.max(0, 1 - rest / warnung);
  }

  bewege(karte: Karte): void {
    this.alter++;
    if (this.inhalt.length) this.seitFang++;
    // Wer klebt, wird mitgetragen.
    if (this.haftet) return;
    if (this.fliegt) this.fliege(karte);
    else if (this.zielort) this.besuche(this.zielort);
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

  /** Zum Zielort schweben und dort schaukeln. */
  private besuche(ziel: Ort): void {
    const dx = ziel.x - this.x;
    const dy = ziel.y + Math.sin(this.alter * W.schaukelTempo) * BESUCH.schaukelt - this.y;
    const weit = Math.max(1, Math.hypot(dx, dy) / BESUCH.tempo);
    this.vx += (dx / weit - this.vx) * W.traegheit * 2;
    this.vy += (dy / weit - this.vy) * W.traegheit * 2;
    this.x += this.vx;
    this.y += this.vy;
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
      if (a.fliegt || b.fliegt || a.haftet || b.haftet) continue;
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
