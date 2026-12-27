import * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';

const BILD = { ruhe: 0, gedrueckt: 1, richtig: 2, halten: 3 };
/** Um so viel rutscht der Buchstabe mit der gedrückten Taste nach unten. */
const TIEFER = 2;

/** Die Taste unter einem Loch. Der Buchstabe darauf kann verblassen. */
export class Tastenkappe {
  private readonly bild: Phaser.GameObjects.Sprite;
  private readonly buchstabe: Pixeltext;
  private readonly buchstabeY: number;
  private richtigBis = 0;
  private tippBis = 0;
  private zeit = 0;

  constructor(szene: Phaser.Scene, mitteX: number, mitteY: number, text: string) {
    this.bild = szene.add.sprite(mitteX, mitteY, 'kuckuck-tasten', 0).setDepth(ansicht.ebenen.tasten);
    this.buchstabeY = mitteY - 8;
    this.buchstabe = new Pixeltext(szene, 0, this.buchstabeY, text, FARBE.schrift).setScale(2).setDepth(ansicht.ebenen.tasten + 1);
    this.buchstabe.setX(mitteX - this.buchstabe.breite);
  }

  /** Leuchtet kurz grün. */
  lobe(): void {
    this.richtigBis = this.zeit + ansicht.taste.erfolgMs;
    this.tippBis = 0;
  }

  /** Blinkt: Hier gehört der Finger hin. */
  zeigHer(ms = ansicht.taste.tippMs): void {
    this.tippBis = this.zeit + ms;
  }

  aktualisiere(ms: number, lage: { gedrueckt: boolean; halten: boolean; gehalten: boolean; beschriftet: boolean }): void {
    this.zeit += ms;
    const blinkt = (lage.halten || this.zeit < this.tippBis) && Math.floor(this.zeit / 160) % 3 < 2;
    let bild = blinkt ? BILD.halten : BILD.ruhe;
    if (lage.gedrueckt) bild = BILD.gedrueckt;
    if (lage.gehalten || this.zeit < this.richtigBis) bild = BILD.richtig;
    this.bild.setFrame(bild);
    this.buchstabe.setY(this.buchstabeY + (bild === BILD.gedrueckt || bild === BILD.richtig ? TIEFER : 0));
    const weit = ansicht.taste.buchstabeProMs * ms;
    this.buchstabe.setAlpha(Phaser.Math.Clamp(this.buchstabe.alpha + (lage.beschriftet ? weit * 3 : -weit / 3), 0, 1));
  }
}
