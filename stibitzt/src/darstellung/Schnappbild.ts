import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import schnappen from '../../daten/arten/schnappen.json';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import type { Schnappen } from '../regeln/Schnappen';
import type { Ereignis } from '../regeln/typen';
import { Ablage } from './Ablage';
import type { Griffbild } from './Griffbild';

/** Aufplumpsen dauert so lange, gelten tut das Gemüse vom ersten Moment an */
const PLUMPS = { ms: 110, hoch: 5 };

export class Schnappbild implements Griffbild {
  private nr = 0;
  private bild?: Phaser.GameObjects.Image;
  private readonly schatten: Phaser.GameObjects.Graphics;
  private readonly ablage: Ablage;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly griff: Schnappen,
  ) {
    this.ablage = new Ablage(szene);
    this.schatten = this.ablage.lege(szene.add.graphics()).setDepth(ansicht.ebenen.gasse);
  }

  aktualisiere(): void {
    const { ziel: z } = this.griff;
    this.schatten.clear();
    if (z?.nr !== this.nr) {
      this.bild?.destroy();
      this.bild = z && this.ablage.lege(neuesBild(this.szene, z.x, z.y, z.beute.bild)).setDepth(ansicht.ebenen.beute);
      this.nr = z?.nr ?? 0;
    }
    if (!z || !this.bild) return;
    const rest = Math.max(0, 1 - Math.max(0, z.alter - z.bleibt) / schnappen.gehtMs);
    const faellt = Math.max(0, 1 - z.alter / PLUMPS.ms) * PLUMPS.hoch;
    this.bild.setPosition(z.x, z.y - faellt).setAlpha(rest);
    // Rollt es, wackelt es dabei.
    this.bild.setAngle(z.vx || z.vy ? Math.sin(z.alter / 140) * 9 : 0);
    this.schatten.fillStyle(0x14162c, 0.45 * rest).fillEllipse(z.x, z.y + z.beute.h / 2, z.beute.b, 5);
  }

  raeume(): void {
    this.ablage.raeume();
  }

  /** Erwischt: Das Stück verschwindet mit der Maus unter dem Tisch. */
  reagiere(e: Ereignis): void {
    if (e.art !== 'gelungen' || !this.bild) return;
    const { bild } = this;
    this.bild = undefined;
    this.nr = 0;
    this.szene.tweens.add({ targets: bild, y: bild.y + 14, alpha: 0, duration: 220, ease: 'Quad.easeIn', onComplete: () => bild.destroy() });
  }
}
