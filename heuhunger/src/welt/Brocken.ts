import { KACHEL } from './geometrie';
import type { Bissstufe, Futterart, Rechteck } from './typen';

/** Ein Stück Futter, das man schieben, belasten und anbeißen kann. */
export class Brocken implements Rechteck {
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  stufe = 0;
  weg = false;
  /** Hängt, bis Brownie es herunterholt. */
  haengt = false;
  /** Fällt durch Bretter, bis es wieder festen Boden hat. */
  faelltDurch = false;
  /** Steckt als Trittstufe in der Wand. */
  steckt = false;
  /** Restzeit, bis es sich von der Platte lösen lässt. */
  rast = 0;
  schwimmt = false;
  /** Sekunden, seit niemand mehr im Boot ist. */
  leer = 0;
  /** Wer zuletzt im Boot war. */
  zuletzt: object[] = [];
  /** Weltzeit, zu der es zuletzt geschoben wurde. */
  geschobenUm = -1;
  aufBoden = false;

  constructor(
    readonly art: string,
    readonly werte: Futterart,
    spalte: number,
    zeile: number,
  ) {
    this.x = spalte * KACHEL + (KACHEL - this.b) / 2;
    this.y = (zeile + 1) * KACHEL - this.h;
  }

  get jetzt(): Bissstufe {
    return this.werte.stufen[Math.min(this.stufe, this.werte.stufen.length - 1)];
  }

  get b(): number {
    return this.steckt ? KACHEL : this.jetzt.b;
  }

  get h(): number {
    return this.steckt ? 5 : this.jetzt.h;
  }

  get boot(): boolean {
    return this.werte.bootAb !== undefined && this.stufe >= this.werte.bootAb && this.schwimmt;
  }

  /** Ein Biss: Das Stück wird kleiner, bleibt aber mit Boden und Mitte an Ort und Stelle. */
  beiss(): void {
    const { b, h } = this;
    this.stufe++;
    if (this.stufe >= this.werte.stufen.length) {
      this.weg = true;
      return;
    }
    this.x += (b - this.b) / 2;
    this.y += h - this.h;
  }
}
