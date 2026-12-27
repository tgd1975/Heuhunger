import * as Phaser from 'phaser';
import { BREITE } from '../anzeige';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';

/** Eine Zeile auf dunkler Tafel, waagrecht zentriert. */
export class Meldung extends Phaser.GameObjects.Container {
  private readonly tafel: Phaser.GameObjects.Graphics;
  private readonly text: Pixeltext;
  private uhr?: Phaser.Time.TimerEvent;

  constructor(szene: Phaser.Scene, y: number) {
    super(szene, 0, y);
    this.tafel = szene.add.graphics();
    this.text = new Pixeltext(szene, 0, 3, ' ', FARBE.hell);
    this.add([this.tafel, this.text]);
    this.setDepth(50).setVisible(false);
    szene.add.existing(this);
  }

  zeige(text: string, dauer?: number): void {
    this.uhr?.remove();
    this.text.setze(text).zentriere(BREITE / 2);
    const b = this.text.breite;
    this.tafel.clear().fillStyle(FARBE.tafel).fillRect(this.text.x - 6, 0, b + 12, 14);
    this.setVisible(true);
    if (dauer) this.uhr = this.scene.time.delayedCall(dauer, () => this.setVisible(false));
  }
}
