import type * as Phaser from 'phaser';
import type { Wer } from '../../../gemeinsam/figuren/wer';
import { geraeusch } from '../../../gemeinsam/ton';

const NIES_MS = 420;

/** Die große Figur mit Duschhaube im Menü. Niest ab und zu eine Blase. */
export class Badegast {
  private readonly bild: Phaser.GameObjects.Sprite;
  private readonly erstes: number;
  private uhr: number;
  private niest = 0;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly wer: Wer,
    private readonly x: number,
    private readonly y: number,
    private readonly blick: 1 | -1,
  ) {
    this.erstes = wer === 'muffin' ? 0 : 2;
    this.uhr = wer === 'muffin' ? 1800 : 4000;
    this.bild = szene.add.sprite(x, y, 'hatschi-badegaeste', this.erstes).setOrigin(0.5, 1).setFlipX(blick < 0).setDepth(5);
  }

  niese(): void {
    this.niest = NIES_MS;
    geraeusch(`nieser_${this.wer}`);
    const art = this.wer === 'muffin' ? 'klein' : 'gross';
    const blase = this.szene.add.sprite(this.x + this.blick * 24, this.y - 12, `hatschi-blase-${art}`).setScale(0.4).setDepth(4);
    const ziel = this.x + this.blick * (this.wer === 'muffin' ? 70 : 52);
    this.szene.tweens.add({ targets: blase, x: ziel, duration: 700, ease: 'Cubic.easeOut' });
    this.szene.tweens.add({ targets: blase, scale: 1, duration: 160 });
    this.szene.tweens.add({ targets: blase, y: -20, delay: 450, duration: 5200, ease: 'Sine.easeIn', onUpdate: () => blase.setFrame(Math.floor(performance.now() / 150) % 4), onComplete: () => blase.destroy() });
  }

  zeichne(ms: number): void {
    if ((this.uhr -= ms) <= 0) {
      this.uhr = 3600 + Math.random() * 2600;
      this.niese();
    }
    this.niest = Math.max(0, this.niest - ms);
    const q = this.niest / NIES_MS;
    this.bild.setFrame(this.erstes + (q > 0 ? 1 : 0)).setScale(1 + 0.14 * q, 1 - 0.12 * q);
  }
}
