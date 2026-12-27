import type * as Phaser from 'phaser';
import { mitteX, unten } from '../welt/geometrie';
import { KACHEL } from '../welt/geometrie';
import type { Welt } from '../welt/Welt';

const VORAUS = 26;
const AUSBLICK_TEMPO = 110;
const AUSBLICK_WEIT = 26 * KACHEL;

/** Weiche Kamera auf der gespielten Figur. Beim Sondieren aus der Deckung fährt sie voraus. */
export class Blickfang {
  private x = 0;
  private y = 0;
  private voraus = 0;
  /** Wie weit Muffins Blick gerade vorausgewandert ist. */
  private ausblick = 0;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly welt: Welt,
  ) {
    this.voraus = welt.figur.blick * VORAUS;
    const ziel = this.ziel();
    this.x = ziel.x;
    this.y = ziel.y;
  }

  get senkrecht(): number {
    const { unten: u, oben } = this.grenzen();
    return u <= oben ? 1 : (this.y - oben) / (u - oben);
  }

  zeichne(dt: number, beben: { x: number; y: number }): void {
    const f = this.welt.figur;
    this.voraus += (f.blick * VORAUS - this.voraus) * Math.min(1, dt * 1.8);
    const spaeht = f.wer === 'muffin' && f.deckung && f.sinnZeit > 0.45;
    if (spaeht) this.ausblick += f.blick * AUSBLICK_TEMPO * dt;
    else this.ausblick -= this.ausblick * Math.min(1, dt * 5);
    this.ausblick = this.begrenzeAusblick();

    const ziel = this.ziel();
    this.x += (ziel.x - this.x) * Math.min(1, dt * 7);
    this.y += (ziel.y - this.y) * Math.min(1, dt * 5);
    const { rechts, unten: u, oben } = this.grenzen();
    this.x = Math.max(0, Math.min(rechts, this.x));
    this.y = Math.max(oben, Math.min(u, this.y));
    this.szene.cameras.main.setScroll(Math.round(this.x) + beben.x, Math.round(this.y) + beben.y);
  }

  private begrenzeAusblick(): number {
    const { rechts } = this.grenzen();
    const start = this.basisX();
    const bis = Math.max(-AUSBLICK_WEIT, Math.min(AUSBLICK_WEIT, this.ausblick));
    return Math.max(-start, Math.min(rechts - start, bis));
  }

  private basisX(): number {
    const { rechts } = this.grenzen();
    return Math.max(0, Math.min(rechts, mitteX(this.welt.figur) + this.voraus - this.szene.scale.width / 2));
  }

  private ziel(): { x: number; y: number } {
    const { unten: u, oben } = this.grenzen();
    const y = unten(this.welt.figur) - this.szene.scale.height * 0.62;
    return { x: this.basisX() + this.ausblick, y: Math.max(oben, Math.min(u, y)) };
  }

  /** Niedrige Level sitzen am unteren Bildrand auf. */
  private grenzen(): { rechts: number; oben: number; unten: number } {
    const { width, height } = this.szene.scale;
    const { breite, hoehe } = this.welt.karte;
    const u = hoehe * KACHEL - height;
    return { rechts: Math.max(0, breite * KACHEL - width), oben: Math.min(0, u), unten: u };
  }
}
