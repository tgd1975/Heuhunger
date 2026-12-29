import * as Phaser from 'phaser';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { lesezeitMs } from '../../../gemeinsam/schrift/lesezeit';
import type { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { geraeusch, knabbere, starteMusik } from '../../../gemeinsam/ton';
import buehne from '../../daten/buehne.json';
import texte from '../../daten/texte.json';
import { hoere } from '../eingabe/ohr';
import { fuelle, t } from '../oberflaeche/texte';
import { brieftext } from '../uebung/brief';
import { zumMenue } from './wege';

const BODEN = buehne.regen.boden;
const HALT = 152;

/** Das Heu kommt. */
export class Finale extends Phaser.Scene {
  private muffin!: Figur;
  private brownie!: Figur;
  private text!: Pixeltext;
  private weiter!: Pixeltext;
  private fertig = false;
  /** Wer schon fertig gelesen hat, drückt weiter. */
  private gelesen?: () => void;

  constructor() {
    super('finale');
  }

  create(): void {
    starteMusik('finale');
    this.fertig = false;
    this.gelesen = undefined;
    this.add.image(-60, -40, 'hintergrund-garten').setOrigin(0);
    this.muffin = new Figur(this, 'muffin', 232, BODEN).setDepth(10).setFlipX(true);
    this.brownie = new Figur(this, 'brownie', 288, BODEN).setDepth(10).setFlipX(true);
    const tafel = new Holztafel(this, 236, 46).setY(8);
    this.text = tafel.schreibe(8, ' ');
    this.weiter = tafel.schreibe(32, ' ', FARBE.tafel);
    const raus = (): void => {
      if (this.fertig) zumMenue(this);
      else this.gelesen?.();
    };
    hoere(this, { steuer: (s) => (s === 'zurueck' ? zumMenue(this) : s === 'ok' && raus()) });
    this.input.on('pointerup', raus);
    void this.ablauf();
  }

  private warte(ms: number): Promise<void> {
    return new Promise((weiter) => this.time.delayedCall(ms, () => weiter()));
  }

  private sag(nr: number): string[] {
    const zeilen = texte.finale[nr].map((z) => fuelle(z, { zeichen: brieftext.length }));
    this.text.setze(zeilen, FARBE.schrift, true).zentriere(118);
    return zeilen;
  }

  /** Wartet, bis die Zeilen gelesen sind oder jemand weiterdrückt. */
  private async lies(zeilen: string[]): Promise<void> {
    this.weiter.setze(t('enter')).zentriere(118);
    await new Promise<void>((weiter) => {
      this.gelesen = weiter;
      this.time.delayedCall(lesezeitMs(zeilen), weiter);
    });
    this.gelesen = undefined;
    this.weiter.setze(' ');
  }

  private fahre(wagen: Phaser.GameObjects.Image): Promise<void> {
    return new Promise((da) => {
      this.tweens.add({ targets: wagen, x: HALT, duration: 2600, ease: 'Quad.easeOut', onComplete: () => da() });
      this.tweens.add({ targets: wagen, y: BODEN + 2, duration: 110, yoyo: true, repeat: 11 });
    });
  }

  private async ablauf(): Promise<void> {
    await this.lies(this.sag(0));
    this.sag(1);
    this.brownie.pose('maennchen');
    this.brownie.pfeif();
    const wagen = this.add.image(-10, BODEN + 3, 'pfoten-heupost').setOrigin(1, 1).setDepth(5);
    await this.fahre(wagen);
    geraeusch('altes_heu');
    // Ein Teil der Ladung landet gleich dort, wo er hingehört.
    const heu = neuesBild(this, 100, 100, 'ziel_heu').setOrigin(0.5, 1).setDepth(8);
    this.tweens.add({ targets: heu, x: 196, duration: 600 });
    this.tweens.add({ targets: heu, y: BODEN + 3, duration: 600, ease: 'Bounce.easeOut' });
    await this.warte(1000);
    const zeilen = this.sag(2);
    this.muffin.pfeif();
    await Promise.all([this.muffin.popcorne(2), this.brownie.popcorne(3)]);
    this.muffin.setFlipX(true).pose('fressen');
    this.brownie.setFlipX(true);
    void this.brownie.geheZu(262, 60).then(() => this.brownie.pose('fressen'));
    knabbere();
    await this.lies(zeilen);
    this.sag(3);
    this.weiter.setze(t('enter')).zentriere(118);
    this.fertig = true;
    this.time.addEvent({ delay: 1400, loop: true, callback: knabbere });
  }
}
