import type { Karte, Ort } from '../Karte';
import { bewegeX, bewegeY, laufeUm } from '../koerper';
import type { Spielfigur } from '../Spielfigur';
import type { Zufall } from '../typen';
import type { Welt } from '../Welt';
import { FELD, WERTE } from '../werte';
import { zwischen } from '../../../../gemeinsam/zufall';
import { Gegner } from './Gegner';

const W = WERTE.gegner;

/** Ein Staubknäuel: trudelt hin und her, fällt über Kanten und hüpft manchmal ein Brett höher. */
export class Lurch extends Gegner {
  private bedenkzeit: number;

  constructor(
    nr: number,
    readonly art: 'lurch' | 'hupflurch',
    x: number,
    y: number,
    private readonly zufall: Zufall,
  ) {
    super(nr, x, y);
    this.bedenkzeit = zwischen(zufall, W[art].ueberlegt);
  }

  protected handle({ karte }: Welt, ziel: Spielfigur | undefined): void {
    const werte = W[this.art];
    if (this.amBoden && --this.bedenkzeit <= 0) this.ueberlege(karte, ziel);
    if (this.amBoden && werte.hupf) this.vy = Math.min(this.vy, -werte.hupf);
    // Beim Sprung hinauf und im freien Fall geht es fast senkrecht, das sieht man kommen.
    const seitlich = this.amBoden || werte.hupf ? 1 : 0.25;
    this.vx = this.richtung * werte.tempo * seitlich * this.eile;
    this.vy = Math.min(W.fallTempo, this.vy + W.schwerkraft);
    if (bewegeX(this, karte)) this.richtung = -this.richtung as 1 | -1;
    bewegeY(this, karte);
    laufeUm(this);
  }

  private ueberlege(karte: Karte, ziel: Ort | undefined): void {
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
