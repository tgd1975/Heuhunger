import * as Phaser from 'phaser';
import buehne from '../../daten/buehne.json';
import { fingerZu } from './tastenlage';

const KEINER = 5;

/** Zwei Hände neben der Tastatur. Sie zeigen, welcher Finger es am nächsten hat. Ein Vorschlag, mehr nicht. */
export class Haende {
  private readonly links: Phaser.GameObjects.Sprite;
  private readonly rechts: Phaser.GameObjects.Sprite;

  constructor(szene: Phaser.Scene) {
    const { links, rechts, y } = buehne.haende;
    this.links = szene.add.sprite(links, y, 'pfoten-haende', KEINER).setOrigin(0);
    this.rechts = szene.add.sprite(rechts, y, 'pfoten-haende', KEINER).setOrigin(0).setFlipX(true);
  }

  zeige(taste: string | undefined): void {
    const f = taste === undefined ? undefined : fingerZu(taste);
    this.links.setFrame(f?.hand === 'links' ? f.finger : KEINER);
    this.rechts.setFrame(f?.hand === 'rechts' ? f.finger : KEINER);
  }
}
