import * as Phaser from 'phaser';
import buehne from '../../daten/buehne.json';
import { istGross, klein } from '../uebung/zeichen';
import { fingerZu } from './tastenlage';

const KLEINER = 0;
const KEINER = 5;

/** Zwei Hände, meist neben der Tastatur. Sie zeigen, welcher Finger es am nächsten hat. Ein Vorschlag, mehr nicht. */
export class Haende {
  private readonly links: Phaser.GameObjects.Sprite;
  private readonly rechts: Phaser.GameObjects.Sprite;

  constructor(szene: Phaser.Scene, { links, rechts, y } = buehne.haende) {
    this.links = szene.add.sprite(links, y, 'pfoten-haende', KEINER).setOrigin(0);
    this.rechts = szene.add.sprite(rechts, y, 'pfoten-haende', KEINER).setOrigin(0).setFlipX(true);
  }

  /** Zählt Groß und Klein (`genau`), hält bei Großbuchstaben der kleine Finger der anderen Hand die Umschalttaste. */
  zeige(zeichen: string | undefined, genau = false): void {
    const f = zeichen === undefined ? undefined : fingerZu(klein(zeichen));
    const andere = f && genau && istGross(zeichen!) ? KLEINER : KEINER;
    this.links.setFrame(f?.hand === 'links' ? f.finger : andere);
    this.rechts.setFrame(f?.hand === 'rechts' ? f.finger : andere);
  }

  verschwinde(): void {
    this.links.setVisible(false);
    this.rechts.setVisible(false);
  }
}
