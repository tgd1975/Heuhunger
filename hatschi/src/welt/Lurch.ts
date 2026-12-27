import type { Karte } from './Karte';
import { bewegeX, bewegeY, laufeUm, type Koerper } from './koerper';
import type { Gegnerart, Zufall } from './typen';
import { FELD, WERTE } from './werte';
import { zwischen } from './zufall';

const W = WERTE.gegner;

/** Ein Staubknäuel: trudelt hin und her, fällt über Kanten und hüpft manchmal ein Brett höher. */
export class Lurch implements Koerper {
  vx = 0;
  vy = 0;
  readonly halb = W.breite / 2;
  readonly hoehe = W.hoehe;
  amBoden = true;
  richtung: 1 | -1;
  gefangen = false;
  /** Schritte, die er noch schneller ist */
  gereizt = 0;
  private bedenkzeit: number;
  private pause = W.startPause;

  constructor(
    readonly nr: number,
    readonly art: Gegnerart,
    public x: number,
    public y: number,
    private readonly zufall: Zufall,
  ) {
    this.richtung = x < 160 ? 1 : -1;
    this.bedenkzeit = zwischen(zufall, W[art].ueberlegt);
  }

  /** `ziel` ist die nächste Figur, falls eine mitspielt. */
  schritt(karte: Karte, ziel: { x: number; y: number } | undefined): void {
    if (this.pause > 0) {
      this.pause--;
      return;
    }
    if (this.gereizt > 0) this.gereizt--;
    const werte = W[this.art];
    if (this.amBoden && --this.bedenkzeit <= 0) this.ueberlege(karte, ziel);
    if (this.amBoden && werte.hupf) this.vy = Math.min(this.vy, -werte.hupf);
    // Beim Sprung hinauf und im freien Fall geht es fast senkrecht, das sieht man kommen.
    const seitlich = this.amBoden || werte.hupf ? 1 : 0.25;
    this.vx = this.richtung * werte.tempo * seitlich * (this.gereizt ? WERTE.gefangen.gereiztFaktor : 1);
    this.vy = Math.min(W.fallTempo, this.vy + W.schwerkraft);
    if (bewegeX(this, karte)) this.richtung = -this.richtung as 1 | -1;
    bewegeY(this, karte);
    laufeUm(this);
  }

  /** Aus der Blase ausgebrochen. */
  brichAus(x: number, y: number): void {
    this.gefangen = false;
    this.x = x;
    this.y = y + this.hoehe / 2;
    this.vy = -1;
    this.amBoden = false;
    this.gereizt = WERTE.gefangen.gereiztZeit;
  }

  private ueberlege(karte: Karte, ziel: { x: number; y: number } | undefined): void {
    const werte = W[this.art];
    this.bedenkzeit = zwischen(this.zufall, werte.ueberlegt) / (this.gereizt ? 2 : 1);
    if (!ziel) return;
    if (ziel.y < this.y - FELD && this.zufall() < werte.springtHinauf) {
      const hoch = this.brettDarueber(karte);
      if (hoch) {
        this.vy = -Math.sqrt(2 * W.schwerkraft * (hoch * FELD + 5));
        return;
      }
    }
    if (this.zufall() < werte.drehtSichZu) this.richtung = ziel.x < this.x ? -1 : 1;
  }

  /** Um wie viele Felder höher ein Brett liegt, auf das er hinaufkann. */
  private brettDarueber(karte: Karte): number {
    const s = Math.floor(this.x / FELD);
    const z = Math.round(this.y / FELD);
    for (let hoch = 2; hoch <= W.sprungHoechstens; hoch++) {
      if (karte.fest(s, z - hoch)) return 0;
      if (karte.traegt(s, z - hoch) && z - hoch > 2) return hoch;
    }
    return 0;
  }
}
