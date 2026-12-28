import * as Phaser from 'phaser';
import { dingbild } from '../grafik';

const GOLD = 0xffd860;
const RAENDER = [[-1, 0], [1, 0], [0, -1], [0, 1]];

/** Ein goldener Rand mit Funkeln um ein Ding, das doppelt zählt. Liegt hinter dem Bild des Dings. */
export class Doppelrand {
  private readonly raender: Phaser.GameObjects.Image[];
  private readonly funke: Phaser.GameObjects.Graphics;

  constructor(szene: Phaser.Scene) {
    this.raender = RAENDER.map(() => szene.add.image(0, 0, 'saustall-dinge', 0).setOrigin(0.5, 1).setTint(GOLD).setTintMode(Phaser.TintModes.FILL));
    this.funke = szene.add.graphics().fillStyle(0xffffff);
    this.funke.fillRect(-2, 0, 5, 1).fillRect(0, -2, 1, 5);
    this.zeige(false);
  }

  /** x, y und winkel wie beim Bild des Dings, x und y also unten mittig. */
  zeichne(was: string, x: number, y: number, tiefe: number, zeit: number, winkel = 0): void {
    this.zeige(true);
    this.raender.forEach((r, i) => r.setFrame(dingbild(was)).setPosition(x + RAENDER[i][0], y + RAENDER[i][1]).setDepth(tiefe - 0.01).setAngle(winkel));
    this.funke.setPosition(x + 6, y - 11).setDepth(tiefe + 0.01).setVisible(zeit % 40 < 24);
  }

  zeige(ja: boolean): void {
    this.raender.forEach((r) => r.setVisible(ja));
    this.funke.setVisible(ja);
  }

  destroy(): void {
    this.raender.forEach((r) => r.destroy());
    this.funke.destroy();
  }
}
