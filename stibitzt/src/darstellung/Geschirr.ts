import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import { abstand } from '../regeln/rechnen';
import type { Ort } from '../regeln/typen';
import type { Ablage } from './Ablage';

/** Meistens Gläser, dazwischen Milch und Kakao. */
const FOLGE = [0, 0, 1, 0, 2, 0, 0, 1, 0, 0, 2];

/** Die Gläser am Tisch. Wo es klirrt, wackelt das nächste. */
export class Geschirr {
  private bilder: Phaser.GameObjects.Image[] = [];

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly ablage: Ablage,
  ) {}

  stelle(orte: Ort[]): void {
    for (const bild of this.bilder) bild.destroy();
    this.bilder = orte.map((o, i) =>
      this.ablage.lege(this.szene.add.image(Math.round(o.x), Math.round(o.y), 'stibitzt-geschirr', FOLGE[i % FOLGE.length])).setDepth(ansicht.ebenen.geschirr),
    );
  }

  wackle(ort: Ort): void {
    const bild = this.bilder.find((b) => abstand(b, ort) < 2);
    if (!bild) return;
    const { x } = bild;
    this.szene.tweens.add({ targets: bild, x: { from: x - 2, to: x + 2 }, duration: ansicht.wackeltMs, yoyo: true, repeat: 3, onComplete: () => bild.setX(x) });
  }
}
