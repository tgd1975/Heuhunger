import * as Phaser from 'phaser';
import { FARBE } from './farben';
import { Pixeltext } from '../schrift/Pixeltext';

/** Malt ein Holzbrett wie am Startbildschirm. */
export function maleHolz(g: Phaser.GameObjects.Graphics, x: number, y: number, b: number, h: number): void {
  g.fillStyle(FARBE.holzDunkel).fillRect(x, y, b, h);
  g.fillStyle(FARBE.holz).fillRect(x + 1, y + 1, b - 2, h - 3);
  g.fillStyle(FARBE.holzHell).fillRect(x + 1, y + 1, b - 2, 1);
}

/** Ein Brett mit Inhalt, mittig im Bild und unabhängig von der Kamera. */
export class Holztafel extends Phaser.GameObjects.Container {
  readonly grund: Phaser.GameObjects.Graphics;

  constructor(
    szene: Phaser.Scene,
    readonly b: number,
    readonly h: number,
  ) {
    super(szene, 0, 0);
    this.grund = szene.add.graphics();
    maleHolz(this.grund, 0, 0, b, h);
    this.add(this.grund);
    this.setDepth(900);
    szene.add.existing(this);
    this.setScrollFactor(0, 0, true);
    this.mittig();
  }

  mittig(): this {
    const { width, height } = this.scene.scale;
    return this.setPosition(Math.round((width - this.b) / 2), Math.round((height - this.h) / 2));
  }

  /** Eine oder mehrere mittige Textzeilen. */
  schreibe(y: number, text: string | string[], farbe: number = FARBE.schrift): Pixeltext {
    const zeile = new Pixeltext(this.scene, 0, y, ' ', farbe).setze(text, farbe, true).zentriere(this.b / 2).fest();
    this.add(zeile);
    return zeile;
  }
}
