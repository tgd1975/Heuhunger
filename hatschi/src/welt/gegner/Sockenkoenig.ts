import type { Spielfigur } from '../Spielfigur';
import type { Zufall } from '../typen';
import type { Welt } from '../Welt';
import { BREIT, FELD, WERTE } from '../werte';
import { zwischen } from '../../../../gemeinsam/zufall';
import { Einzelsocke } from './Einzelsocke';
import { Grosser } from './Grosser';

const W = WERTE.sockenkoenig;

export type Koenigslage = 'freut' | 'geht' | 'duckt' | 'springt' | 'landet' | 'holt' | 'wirft';

/** Der Sockenkönig: stapft herum, springt auf einen zu oder wirft Socken. Vor jedem Angriff holt er sichtbar aus. */
export class Sockenkoenig extends Grosser {
  readonly art = 'sockenkoenig';
  lage: Koenigslage = 'geht';
  uhr = 0;
  /** Wohin er springt, steht schon beim Ducken fest. */
  zielX = 0;
  private naechster: 'duckt' | 'holt' = 'duckt';

  constructor(nr: number, x: number, y: number, private readonly zufall: Zufall, zuZweit: boolean) {
    super(nr, x, y, W, zuZweit);
  }

  protected handle(welt: Welt, ziel: Spielfigur | undefined): void {
    // Wütend geht alles etwas schneller, die Ankündigung bleibt aber lang genug.
    this.uhr += this.wuetend ? W.wuetendFaktor : 1;
    switch (this.lage) {
      case 'geht':
        this.gehe(ziel);
        if (this.uhr >= W.gehZeit) this.hole(welt, ziel);
        break;
      case 'duckt':
        if (this.uhr >= W.duckZeit) this.springe(welt);
        break;
      case 'springt':
        this.fliege(welt);
        break;
      case 'landet':
        if (this.uhr >= W.landeZeit) this.wechsle('geht');
        break;
      case 'holt':
        if (this.uhr >= W.holZeit) this.wirf(welt);
        break;
      case 'freut':
        // Siegesrunde zur Mitte: Wer neu anfängt, steht nicht gleich wieder vor ihm.
        this.richtung = this.x < BREIT / 2 ? 1 : -1;
        if (Math.abs(this.x - BREIT / 2) > 4) this.x += this.richtung * W.tempo * 2;
        if (this.uhr >= W.freutZeit) this.wechsle('geht');
        break;
      case 'wirft':
        if (this.uhr >= W.wurfZeit) this.wechsle('geht');
    }
  }

  override freut(): void {
    if (this.y < this.boden) return;
    this.wechsle('freut');
  }

  private wechsle(lage: Koenigslage): void {
    this.lage = lage;
    this.uhr = 0;
  }

  private gehe(ziel: Spielfigur | undefined): void {
    if (ziel && Math.abs(ziel.x - this.x) > 4) this.richtung = ziel.x < this.x ? -1 : 1;
    this.x = this.klemme(this.x + this.richtung * W.tempo * (this.wuetend ? W.wuetendFaktor : 1));
  }

  /** Abwechselnd ein Sprung und ein Wurf. Liegen schon genug Socken herum, springt er lieber. */
  private hole(welt: Welt, ziel: Spielfigur | undefined): void {
    const genug = welt.gegner.filter((g) => !g.gross).length >= W.sockenHoechstens;
    const lage = genug ? 'duckt' : this.naechster;
    this.naechster = lage === 'duckt' ? 'holt' : 'duckt';
    this.zielX = this.klemme(ziel?.x ?? BREIT / 2);
    this.wechsle(lage);
    welt.melde({ art: 'warnt', wen: this.art, x: this.x, y: this.y });
  }

  private springe(welt: Welt): void {
    this.vy = -W.sprungTempo;
    this.vx = (this.zielX - this.x) / ((2 * W.sprungTempo) / W.schwerkraft);
    this.wechsle('springt');
    welt.melde({ art: 'schnalzt', x: this.x, y: this.y });
  }

  private fliege(welt: Welt): void {
    this.vy += W.schwerkraft;
    this.x = this.klemme(this.x + this.vx);
    this.y = Math.min(this.boden, this.y + this.vy);
    if (this.y < this.boden) return;
    this.vx = this.vy = 0;
    this.wechsle('landet');
    welt.melde({ art: 'stampft', x: this.x, y: this.y });
  }

  private wirf(welt: Welt): void {
    const anzahl = this.wuetend ? W.wurfWuetend : W.wurf;
    for (let i = 0; i < anzahl; i++) {
      const seite = i % 2 ? -this.richtung : this.richtung;
      const socke = new Einzelsocke(welt.naechsteNummer(), this.x, this.y - this.hoehe + FELD);
      welt.gegner.push(socke.wirf(seite * zwischen(this.zufall, W.wurfSeite), -zwischen(this.zufall, W.wurfHoch)));
    }
    this.wechsle('wirft');
    welt.melde({ art: 'wirft', x: this.x, y: this.y - this.hoehe });
  }

  private klemme(x: number): number {
    return Math.min(BREIT - FELD - this.halb, Math.max(FELD + this.halb, x));
  }
}
