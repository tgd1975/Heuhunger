import * as Phaser from 'phaser';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import buehne from '../../daten/buehne.json';

/** Tisch mit Muffin links und Brownie rechts. */
export class Buehne {
  readonly muffin: Figur;
  readonly brownie: Figur;
  private schuettelt?: Phaser.Time.TimerEvent;
  private huepft = false;

  constructor(private readonly szene: Phaser.Scene, boden = buehne.figuren.boden) {
    szene.add.image(0, 0, 'pfoten-tisch').setOrigin(0);
    this.muffin = new Figur(szene, 'muffin', buehne.figuren.muffin, boden);
    this.brownie = new Figur(szene, 'brownie', buehne.figuren.brownie, boden).setFlipX(true);
  }

  /** Muffin schüttelt den Kopf. Mehr passiert bei einer falschen Taste nicht. */
  schuettle(): void {
    this.schuettelt?.remove();
    this.muffin.setFlipX(true);
    const dreh = (): void => void this.muffin.setFlipX(!this.muffin.flipX);
    // Eine ungerade Zahl von Drehungen, damit er am Schluss wieder nach vorne schaut.
    this.schuettelt = this.szene.time.addEvent({ delay: 100, repeat: 2, callback: dreh });
  }

  /** Brownie freut sich. */
  lobe(): void {
    if (this.huepft) return;
    this.huepft = true;
    void this.brownie.springeNach(this.brownie.x, this.brownie.y, 8, 260).then(() => {
      this.brownie.setFlipX(true).pose('stehen');
      this.huepft = false;
    });
  }
}
