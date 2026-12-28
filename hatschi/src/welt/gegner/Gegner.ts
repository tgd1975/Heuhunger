import type { Karte } from '../Karte';
import type { Koerper } from '../koerper';
import type { Spielfigur } from '../Spielfigur';
import type { Gegnerart } from '../typen';
import type { Welt } from '../Welt';
import { WERTE } from '../werte';

const W = WERTE.gegner;

/** Was alle Gegner können: herumtreiben, gefangen werden, beleidigt wieder ausbrechen. */
export abstract class Gegner implements Koerper {
  abstract readonly art: Gegnerart;
  vx = 0;
  vy = 0;
  halb: number = W.breite / 2;
  hoehe: number = W.hoehe;
  amBoden = true;
  richtung: 1 | -1;
  /** Steckt in einer Blase, im Wasserschwall oder im Luftstoß */
  gefangen = false;
  /** Schritte, die er noch schneller ist */
  gereizt = 0;
  protected pause: number = W.startPause;

  constructor(
    readonly nr: number,
    public x: number,
    public y: number,
  ) {
    this.richtung = x < 160 ? 1 : -1;
  }

  /** Die Großen passen in keine Blase, an ihnen bleiben sie kleben. */
  get gross(): boolean {
    return false;
  }

  /** `ziel` ist die nächste Figur, falls eine mitspielt. */
  schritt(welt: Welt, ziel: Spielfigur | undefined): void {
    if (this.pause > 0) {
      this.pause--;
      return;
    }
    if (this.gereizt > 0) this.gereizt--;
    this.handle(welt, ziel);
  }

  protected abstract handle(welt: Welt, ziel: Spielfigur | undefined): void;

  beruehrt(f: Spielfigur): boolean {
    const { seite, hoehe } = W.beruehrung;
    return Math.abs(this.x - f.x) < seite && Math.abs(this.y - this.hoehe / 2 - f.mitteY) < hoehe;
  }

  /** Jemand ist erwischt worden, von wem auch immer. */
  freut(): void {}

  /** Aus der Blase ausgebrochen. */
  brichAus(x: number, y: number, _karte: Karte): void {
    this.gefangen = false;
    this.x = x;
    this.y = y + this.hoehe / 2;
    this.vy = -1;
    this.amBoden = false;
    this.gereizt = WERTE.gefangen.gereiztZeit;
  }

  protected get eile(): number {
    return this.gereizt ? WERTE.gefangen.gereiztFaktor : 1;
  }
}
