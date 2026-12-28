import daten from '../../daten/futter.json';
import type { Karte } from './Karte';
import type { Kette } from './blasen/Kette';
import { bewegeX, bewegeY, laufeUm, type Koerper } from './koerper';
import type { Fundstueck, Gegnerart, Zufall } from './typen';
import { BREIT, FELD, WERTE } from './werte';
import { zwischen } from '../../../gemeinsam/zufall';

/** Ein sauberer Lurch im hohen Bogen. Wo er landet, liegt gleich sein Gemüse. */
export class Fliegender implements Koerper {
  vx: number;
  vy: number;
  readonly halb = WERTE.futter.breite / 2;
  readonly hoehe = WERTE.futter.hoehe;
  amBoden = false;
  alter = 0;

  constructor(
    readonly nr: number,
    readonly art: Gegnerart,
    readonly stufe: number,
    readonly kette: Kette,
    public x: number,
    public y: number,
    zufall: Zufall,
  ) {
    this.vx = zwischen(zufall, WERTE.flug.tempoSeite) * (zufall() < 0.5 ? -1 : 1);
    this.vy = -WERTE.flug.tempoHoch;
  }

  /** Liefert, ob er gelandet ist. */
  schritt(karte: Karte): boolean {
    const F = WERTE.flug;
    this.vy = Math.min(F.fallTempo, this.vy + F.schwerkraft);
    if (++this.alter < F.zeit || this.vy <= 0 || karte.verbaut(this.x, this.y, this.halb, this.hoehe)) {
      this.x += this.vx;
      this.y += this.vy;
      const rand = FELD + this.halb;
      if (this.x < rand || this.x > BREIT - rand) {
        this.x = Math.min(BREIT - rand, Math.max(rand, this.x));
        this.vx = -this.vx;
      }
    } else {
      const seite = this.vx;
      if (bewegeX(this, karte)) this.vx = -seite;
      bewegeY(this, karte);
    }
    // An der Decke prallen sie ab, damit man sie nicht aus den Augen verliert.
    if (this.vy < 0 && this.y - this.hoehe < 2 * FELD) this.vy = -this.vy * F.abprall;
    laufeUm(this);
    return this.amBoden;
  }
}

/** Gemüse oder Leckerli zum Einsammeln. */
export class Futter implements Koerper {
  vx = 0;
  vy = 0;
  readonly halb = WERTE.futter.breite / 2;
  readonly hoehe = WERTE.futter.hoehe - 1;
  amBoden = false;
  alter = 0;

  constructor(
    readonly nr: number,
    readonly art: string,
    readonly bild: string,
    private readonly grundpunkte: number,
    public x: number,
    public y: number,
    /** Liegt von Anfang an da und verdirbt nicht */
    readonly bleibt: boolean,
    private readonly kette?: Kette,
  ) {}

  static vonKette(f: Fliegender): Futter {
    const { art, bild, punkte } = daten.stufen[Math.min(f.stufe, daten.stufen.length - 1)];
    return new Futter(f.nr, art, bild, punkte, f.x, f.y, false, f.kette);
  }

  static leckerli(nr: number, x: number, y: number, bleibt: boolean): Futter {
    const { art, bild, punkte } = daten.leckerli;
    return new Futter(nr, art, bild, punkte, x, y, bleibt);
  }

  static salat(nr: number, x: number, y: number, bleibt = true): Futter {
    const { art, bild, punkte } = daten.salatImHeu;
    return new Futter(nr, art, bild, punkte, x, y, bleibt);
  }

  static fundstueck(nr: number, was: Fundstueck, x: number, y: number): Futter {
    return new Futter(nr, was, was, daten.fundstueck.punkte, x, y, true);
  }

  get punkte(): number {
    return this.grundpunkte * (this.kette?.doppelt ? WERTE.zuZweit.doppelFaktor : 1);
  }

  get rest(): number {
    return this.bleibt ? Infinity : WERTE.futter.lebenszeit - this.alter;
  }

  schritt(karte: Karte): void {
    this.alter++;
    this.vy = Math.min(WERTE.futter.fallTempo, this.vy + WERTE.futter.schwerkraft);
    bewegeY(this, karte);
    laufeUm(this);
  }
}
