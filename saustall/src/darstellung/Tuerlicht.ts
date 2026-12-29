import type * as Phaser from 'phaser';
import { EBENE } from '../ansicht';

/** Die Tür geht auf: Licht fällt von rechts herein, und jemand steht darin. */
export class Tuerlicht {
  private readonly g: Phaser.GameObjects.Graphics;
  private offen = 0;

  /** `schatten`: ob am Boden jemand in der Tür zu sehen ist. `tiefe`: was davor steht, bleibt wie es ist. */
  constructor(
    szene: Phaser.Scene,
    private readonly schatten = true,
    tiefe = EBENE.licht,
  ) {
    this.g = szene.add.graphics().setDepth(tiefe);
  }

  /** `schritte`: wie viel Zeit seit dem letzten Mal vergangen ist, 60 je Sekunde */
  oeffne(schritte = 1): void {
    if (this.offen < 1) this.offen = Math.min(1, this.offen + 0.035 * schritte);
    const q = 1 - (1 - this.offen) ** 2;
    const links = 320 - 210 * q;
    this.g.clear();
    this.g.fillStyle(0xffe9a8, 0.34).fillTriangle(320, 46, 320, 180, links - 40, 180).fillTriangle(320, 46, links - 40, 180, links + 60, 148);
    if (!this.schatten) return;
    // Der Schatten am Boden: Beine, Rumpf, Kopf
    const s = (x: number, y: number, b: number, h: number): void => void this.g.fillStyle(0x3a2c40, 0.42).fillEllipse(320 - (320 - x) * q, y, b * q, h);
    s(285, 166, 90, 7);
    s(285, 173, 90, 7);
    s(228, 169, 62, 18);
    s(186, 169, 24, 13);
  }
}
