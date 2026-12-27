import * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import loecher from '../../daten/loecher.json';
import type { Tastenangabe } from '../regeln/Satz';
import type { Taste } from '../regeln/typen';
import { Tastenzeichen } from './Tastenzeichen';

const BILD = { ruhe: 0, gedrueckt: 1, richtig: 2, halten: 3 };
/** Die Vorderkante der Taste gehört nicht zur beschrifteten Fläche. */
const KANTE = 1;

/** Die Taste unter einem Loch. Der Buchstabe darauf kann verblassen. */
export class Tastenkappe {
  private readonly bild: Phaser.GameObjects.Sprite;
  readonly y: number;
  private readonly buchstabe: Tastenzeichen;
  private readonly tiefer: number;
  private readonly buchstabeY: number;
  private richtigBis = 0;
  private tippBis = 0;
  private zeit = 0;

  constructor(szene: Phaser.Scene, taste: Taste, { ort: [x, y], kappe = 'schmal' }: Tastenangabe) {
    const { hoehe, unterMitte } = loecher.kappen[kappe];
    this.y = y + unterMitte;
    // Wie weit der Buchstabe mit der gedrückten Taste nach unten rutscht.
    this.tiefer = kappe === 'leer' ? 1 : 2;
    this.bild = szene.add.sprite(x, y + unterMitte - hoehe / 2, `kuckuck-taste-${kappe}`, 0).setOrigin(0.5, 0).setDepth(ansicht.ebenen.tasten);
    this.buchstabe = new Tastenzeichen(szene, x, this.y - KANTE, taste, true).setDepth(ansicht.ebenen.tasten + 1);
    this.buchstabeY = this.buchstabe.y;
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
    this.buchstabe.setY(this.buchstabeY + (bild === BILD.gedrueckt || bild === BILD.richtig ? this.tiefer : 0));
    const weit = ansicht.taste.buchstabeProMs * ms;
    this.buchstabe.setAlpha(Phaser.Math.Clamp(this.buchstabe.alpha + (lage.beschriftet ? weit * 3 : -weit / 3), 0, 1));
  }
}
