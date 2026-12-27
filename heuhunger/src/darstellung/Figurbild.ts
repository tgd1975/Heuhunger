import type * as Phaser from 'phaser';
import { posenbild, type Pose } from '../../../gemeinsam/figuren/posen';
import type { Figurkoerper } from '../welt/Figurkoerper';
import { mitteX, unten } from '../welt/geometrie';
import type { Welt } from '../welt/Welt';
import { EBENE } from './ebenen';
import type { Stempel } from './Stempel';

/** Pixel, nach denen beim Gehen das Bein wechselt. */
const SCHRITT = { laufen: 9, kriechen: 6 };

/** Zeichnet ein Meerschweinchen passend zu dem, was es gerade tut. */
export class Figurbild {
  private readonly bild: Phaser.GameObjects.Sprite;
  private weg = 0;
  private zuletztX: number;
  private uhr = 0;
  /** Sekunden, in denen eine Pose von außen vorgeht, etwa ein Schreck. */
  private vorrang?: { pose: Pose; rest: number };

  constructor(
    szene: Phaser.Scene,
    readonly figur: Figurkoerper,
    private readonly nummer: number,
  ) {
    this.zuletztX = figur.x;
    this.bild = szene.add.sprite(0, 0, figur.wer).setOrigin(0.5, 1).setDepth(EBENE.figuren);
  }

  zeigeKurz(pose: Pose, sekunden: number): void {
    this.vorrang = { pose, rest: sekunden };
  }

  zeichne(welt: Welt, stempel: Stempel, dt: number): void {
    const f = this.figur;
    this.uhr += dt;
    this.weg += Math.abs(f.x - this.zuletztX);
    this.zuletztX = f.x;
    if (this.vorrang && (this.vorrang.rest -= dt) <= 0) this.vorrang = undefined;

    const x = Math.round(mitteX(f));
    const y = Math.round(unten(f)) - this.huepfer(welt);
    const flackert = f.gefangen > 0 && f.gefangen < 0.45 && Math.floor(this.uhr * 16) % 2 === 0;
    this.bild
      .setFrame(posenbild(this.pose(welt)))
      .setPosition(x, y)
      .setFlipX(f.blick < 0)
      .setVisible(!flackert)
      .setDepth(EBENE.figuren + (welt.figur === f ? 1 : 0));
    if (f.blatt) {
      const wippt = Math.floor(this.weg / SCHRITT.laufen) % 2;
      stempel.setze(`getragen-${this.nummer}`, 'blatt', x, y - (f.haltung === 'kriechen' ? 9 : 16) - wippt, { ebene: EBENE.figuren + 2 });
    }
  }

  private pose(welt: Welt): Pose {
    const f = this.figur;
    if (f.gefangen > 0) return 'schreck';
    if (this.vorrang) return this.vorrang.pose;
    if (f.kauZeit > 0) return Math.floor(this.uhr * 9) % 2 ? 'fressen' : 'schnuppern';
    if (f.rund > 0) return 'rund';
    // Vor dem ersten Schritt weiß die Simulation noch nicht, dass die Figur steht.
    if (welt.zeit === 0) return 'stehen';
    const laeuft = Math.abs(f.vx) > 1;
    if (f.haltung === 'kriechen') return laeuft && this.bein(SCHRITT.kriechen) ? 'kriechen2' : 'kriechen';
    if (f.haltung === 'maennchen') return 'maennchen';
    if (!f.aufBoden && !(f.traeger || f.seitBoden < 0.05)) return f.popcorn > 0 ? 'popcornen' : 'springen';
    if (f.sinnZeit > 0 && f.wer === 'brownie') return 'schnuppern';
    if (laeuft) return this.bein(SCHRITT.laufen) ? 'laufen2' : 'laufen';
    // Nach dem Schnuppern liest Brownie noch kurz in der Luft weiter.
    return f.wer === 'brownie' && welt.geschnuppert > 9.4 ? 'schnuppern' : 'stehen';
  }

  private bein(laenge: number): boolean {
    return Math.floor(this.weg / laenge) % 2 === 1;
  }

  /** Vor Freude kleine Hüpfer, solange das Leckerli nachwirkt. */
  private huepfer(welt: Welt): number {
    const f = this.figur;
    const freut = welt.fertig || (f.popcorn > 0 && f.aufBoden && f.haltung === 'normal');
    return freut ? Math.round(Math.abs(Math.sin(this.uhr * 9 + this.nummer)) * (welt.fertig ? 7 : 3)) : 0;
  }
}
