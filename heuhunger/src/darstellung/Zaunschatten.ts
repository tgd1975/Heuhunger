import type * as Phaser from 'phaser';
import type { Welt } from '../welt/Welt';
import { EBENE } from './ebenen';

const LATTE = { b: 14, luecke: 6, spitze: 6 };

/** Im Garten kriecht der Schatten des Zauns über die Wiese. Ist er drüben, ist die Zeit um. */
export class Zaunschatten {
  private readonly stift: Phaser.GameObjects.Graphics;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly welt: Welt,
  ) {
    this.stift = szene.add.graphics().setScrollFactor(0).setDepth(EBENE.schatten);
  }

  zeichne(): void {
    const { width, height } = this.szene.scale;
    const teil = Math.min(1, this.welt.zeit / (this.welt.level.zeit ?? 1));
    const kante = Math.round(teil * (width + LATTE.spitze)) - LATTE.spitze;
    this.stift.clear().fillStyle(0x283048, 0.24);
    if (kante > 0) this.stift.fillRect(0, 0, kante, height);
    for (let y = 0; y < height; y += LATTE.b + LATTE.luecke) {
      for (let i = 0; i < LATTE.spitze; i++) this.stift.fillRect(kante + i, y + i, 1, LATTE.b - 2 * i);
    }
  }
}
