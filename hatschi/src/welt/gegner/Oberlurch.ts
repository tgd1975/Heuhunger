import type { Kette } from '../blasen/Kette';
import type { Spielfigur } from '../Spielfigur';
import type { Zufall } from '../typen';
import type { Welt } from '../Welt';
import { BREIT, FELD, WERTE } from '../werte';
import { zwischen } from '../../../../gemeinsam/zufall';
import { Grosser } from './Grosser';
import { Kleinlurch } from './Kleinlurch';

const W = WERTE.oberlurch;

export type Oberlage = 'geht' | 'plustert' | 'rollt' | 'duckt' | 'springt' | 'landet' | 'freut';

/** Der Oberlurch: Jeder Treffer schlägt kleine Lurche aus ihm heraus, und er wird kleiner. Holt er sie zurück, wächst er wieder. */
export class Oberlurch extends Grosser {
  readonly art = 'oberlurch';
  lage: Oberlage = 'geht';
  uhr = 0;
  zielX = 0;
  private naechster: 'plustert' | 'duckt' = 'plustert';
  /** Schaden, für den noch kein kleiner Lurch herausgefallen ist */
  private lose = 0;

  constructor(nr: number, x: number, y: number, private readonly zufall: Zufall, zuZweit: boolean) {
    super(nr, x, y, { breite: W.groessen[0].breite, hoehe: W.groessen[0].hoehe, leben: W.leben, lebenZuZweit: W.lebenZuZweit }, zuZweit);
  }

  /** 0 ist der volle Klotz, danach zweimal kleiner. */
  get stufe(): number {
    const anteil = this.leben / this.voll;
    return anteil > W.stufenAb[0] ? 0 : anteil > W.stufenAb[1] ? 1 : 2;
  }

  /** Beim Rollen und Springen gefährlich, beim Verschnaufen angreifbar wie sonst auch. */
  get kommt(): boolean {
    return this.lage === 'plustert' || this.lage === 'rollt';
  }

  /** Ein kleiner Lurch ist heimgekehrt. */
  nimmAuf(welt: Welt, g: Kleinlurch): void {
    welt.gegner.splice(welt.gegner.indexOf(g), 1);
    this.leben = Math.min(this.voll, this.leben + W.heilt);
    this.passeAn();
    welt.melde({ art: 'waechst', x: this.x, y: this.y - this.hoehe });
  }

  protected override get gemuese(): number {
    return W.gemuese;
  }

  override freut(): void {
    if (this.y >= this.boden) this.wechsle('freut');
  }

  protected handle(welt: Welt, ziel: Spielfigur | undefined): void {
    this.uhr += 1 + this.stufe * W.schnellerJeStufe;
    switch (this.lage) {
      case 'geht':
        if (ziel && Math.abs(ziel.x - this.x) > 4) this.richtung = ziel.x < this.x ? -1 : 1;
        this.x = this.klemme(this.x + this.richtung * W.tempo);
        if (this.uhr >= W.gehZeit) this.hole(welt, ziel);
        break;
      case 'plustert':
        if (this.uhr < W.plusterZeit) break;
        this.wechsle('rollt');
        welt.melde({ art: 'schnalzt', x: this.x, y: this.y });
        break;
      case 'rollt':
        this.rolle(welt);
        break;
      case 'duckt':
        if (this.uhr < W.duckZeit) break;
        this.vy = -W.sprungTempo;
        this.vx = (this.zielX - this.x) / ((2 * W.sprungTempo) / W.schwerkraft);
        this.wechsle('springt');
        break;
      case 'springt':
        this.fliege(welt);
        break;
      case 'landet':
        if (this.uhr >= W.landeZeit) this.wechsle('geht');
        break;
      case 'freut':
        if (Math.abs(this.x - BREIT / 2) > 4) this.x += Math.sign(BREIT / 2 - this.x) * W.tempo * 2;
        if (this.uhr >= W.freutZeit) this.wechsle('geht');
    }
  }

  protected override beiTreffer(welt: Welt, kette: Kette, schaden: number): void {
    this.passeAn();
    this.lose += schaden;
    while (this.lose >= W.schadenJeKleiner) {
      this.lose -= W.schadenJeKleiner;
      if (welt.gegner.filter((g) => !g.gross).length >= W.kleineHoechstens) continue;
      // Weg von dem, der gestupst hat, damit niemand sie gleich auf den Kopf bekommt
      const k = new Kleinlurch(welt.naechsteNummer(), this.x, this.y - this.hoehe + FELD, this.zufall, this);
      k.vy = -zwischen(this.zufall, W.wurfHoch);
      k.richtung = kette.richtung;
      k.amBoden = false;
      welt.gegner.push(k);
    }
  }

  private hole(welt: Welt, ziel: Spielfigur | undefined): void {
    this.zielX = this.klemme(ziel?.x ?? BREIT / 2);
    this.wechsle(this.naechster);
    this.naechster = this.naechster === 'plustert' ? 'duckt' : 'plustert';
    welt.melde({ art: 'warnt', wen: this.art, x: this.x, y: this.y });
  }

  /** Einmal quer durchs Zimmer, bis er an der Wand anstößt. Von den Brettern aus schaut man zu. */
  private rolle(welt: Welt): void {
    const x = this.x + this.richtung * W.rollTempo;
    this.x = this.klemme(x);
    if (this.x === x) return;
    this.wechsle('landet');
    this.richtung = -this.richtung as 1 | -1;
    welt.melde({ art: 'stampft', x: this.x, y: this.y });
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

  private passeAn(): void {
    const { breite, hoehe } = W.groessen[this.stufe];
    this.halb = breite / 2;
    this.hoehe = hoehe;
    this.x = this.klemme(this.x);
  }

  private wechsle(lage: Oberlage): void {
    this.lage = lage;
    this.uhr = 0;
  }

  private klemme(x: number): number {
    return Math.min(BREIT - FELD - this.halb, Math.max(FELD + this.halb, x));
  }
}
