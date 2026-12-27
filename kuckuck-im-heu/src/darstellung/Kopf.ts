import * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import loecher from '../../daten/loecher.json';
import type { Gastart } from '../regeln/typen';

const K = ansicht.kopf;
const { breite, hoehe, posen } = loecher.kopf;
export type Pose = 'schauen' | 'blinzeln' | 'nase' | 'nase2' | 'kauen' | 'kauen2' | 'froh';

/** Ein Kopf, der sich von unten über eine Kante schiebt. Was darunter liegt, wird abgeschnitten. */
export class Kopf extends Phaser.GameObjects.Sprite {
  /** So viele Pixel schauen gerade heraus */
  hoch = 0;
  private wer: Gastart = 'muffin';

  constructor(
    szene: Phaser.Scene,
    mitteX: number,
    private readonly kanteY: number,
  ) {
    super(szene, mitteX - breite / 2, kanteY, 'kuckuck-muffin', 0);
    this.setOrigin(0).setVisible(false).setDepth(ansicht.ebenen.koepfe);
    szene.add.existing(this);
  }

  werde(wer: Gastart): this {
    this.wer = wer;
    this.hoch = 0;
    return this;
  }

  zeige(pose: Pose): this {
    this.setTexture(`kuckuck-${this.wer}`, posen.indexOf(pose));
    const hoch = Math.round(this.hoch);
    this.setVisible(hoch > 0).setY(this.kanteY - hoch);
    this.setCrop(0, 0, breite, Math.min(hoehe, hoch));
    return this;
  }

  /** Schiebt sich ein Stück in Richtung `ziel`. */
  ruecke(ziel: number, ms: number): void {
    const weit = K.tempo * ms;
    this.hoch += Math.min(weit, Math.max(-weit, ziel - this.hoch));
  }
}

/** Schauen, dazwischen kurz blinzeln. `zeit` darf für jeden Kopf verschoben sein. */
export function schaupose(zeit: number): Pose {
  return zeit % K.blinzelAlleMs > K.blinzelAlleMs - K.blinzelMs ? 'blinzeln' : 'schauen';
}

/** Wechselt gleichmäßig zwischen zwei Bildern. */
export function wechselpose(zeit: number, ms: number, a: Pose, b: Pose): Pose {
  return Math.floor(zeit / ms) % 2 ? b : a;
}
