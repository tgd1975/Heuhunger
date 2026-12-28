import * as Phaser from 'phaser';
import buehne from '../../daten/buehne.json';
import type { Blatt } from '../uebung/Blattregen';
import { Schriftbild } from './Schriftbild';
import { faerbe } from './tippfarben';
import { breite } from './tippschrift';

const D = buehne.blatt;
const HOEHE = 36;
const MASS = 2;
const TEXTUR = 'pfoten-blaetter';

/** Ein Salatblatt mit seinem Wort. Ursprung ist oben in der Mitte. */
export class Salatblatt extends Phaser.GameObjects.Container {
  private readonly wort: Schriftbild;
  private readonly breit: number;

  constructor(szene: Phaser.Scene, readonly blatt: Blatt) {
    super(szene, D.bahnen[blatt.bahn], D.oben);
    szene.add.existing(this);
    const text = breite(blatt.zeile.anzeige) * MASS;
    const gefunden = D.breiten.findIndex((b) => b - D.rand >= text);
    const nr = gefunden < 0 ? D.breiten.length - 1 : gefunden;
    this.breit = D.breiten[nr];
    const textur = szene.textures.get(TEXTUR);
    if (!textur.has(`b${nr}`)) textur.add(`b${nr}`, 0, 0, nr * HOEHE, this.breit, HOEHE);
    this.add(szene.add.image(-this.breit / 2, 0, TEXTUR, `b${nr}`).setOrigin(0));
    // Die helle Mitte liegt wegen des Strunks etwas links.
    this.wort = new Schriftbild(szene, Math.round(-text / 2) - 4, 8, breite(blatt.zeile.anzeige) + 1).setScale(MASS);
    this.add(this.wort);
    this.schreibe();
  }

  schreibe(): void {
    this.wort.zeile(faerbe(this.blatt.zeile).map((z) => ({ ...z, strich: this.blatt.zeile.stelle ? z.strich : undefined })));
  }

  /** Segelt: gleichmäßig nach unten, dabei hin und her. */
  bewege(): void {
    const { weg, bahn } = this.blatt;
    const halb = this.breit / 2;
    const x = D.bahnen[bahn] + Math.sin(weg * 9 + this.blatt.nr) * D.schaukeln;
    this.setPosition(Math.round(Math.min(320 - halb, Math.max(halb, x))), Math.round(D.oben + (D.unten - D.oben) * weg));
  }

  /** Wird kleiner und verschwindet bei (x, y). */
  verschwinde(x: number, y: number, dauer: number): void {
    this.scene.tweens.add({ targets: this, x, y, scale: 0.15, alpha: 0.4, duration: dauer, onComplete: () => this.destroy() });
  }
}
