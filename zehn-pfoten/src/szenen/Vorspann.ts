import * as Phaser from 'phaser';
import type { Pose } from '../../../gemeinsam/figuren/posen';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import type { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { klick, starteMusik } from '../../../gemeinsam/ton';
import texte from '../../daten/texte.json';
import { speichere, stand } from '../ablage';
import { Buehne } from '../darstellung/Buehne';
import { Tastatur } from '../darstellung/Tastatur';
import { hoere } from '../eingabe/ohr';
import { t } from '../oberflaeche/texte';
import { zumMenue } from './wege';

/** Beim ersten Mal: wie die zwei zur Tastatur gekommen sind. */
export class Vorspann extends Phaser.Scene {
  private bild = 0;
  private buehne!: Buehne;
  private text!: Pixeltext;

  constructor() {
    super('vorspann');
  }

  create(): void {
    starteMusik('start');
    this.bild = 0;
    this.buehne = new Buehne(this);
    new Tastatur(this);
    const tafel = new Holztafel(this, 210, 50).setY(16);
    this.text = tafel.schreibe(9, texte.vorspann[0].text);
    tafel.schreibe(35, t('enter'), FARBE.tafel);
    hoere(this, { steuer: (s) => (s === 'zurueck' ? this.fertig() : s === 'ok' && this.weiter()), zeichen: (z) => z === ' ' && this.weiter() });
    this.input.on('pointerup', () => this.weiter());
    this.zeige();
  }

  private weiter(): void {
    klick();
    this.bild += 1;
    if (this.bild >= texte.vorspann.length) this.fertig();
    else this.zeige();
  }

  private zeige(): void {
    const { text, muffin, brownie } = texte.vorspann[this.bild];
    this.text.setze(text, FARBE.schrift, true).zentriere(105);
    this.buehne.muffin.pose(muffin as Pose);
    this.buehne.brownie.pose(brownie as Pose);
  }

  private fertig(): void {
    stand.vorspann = true;
    speichere();
    zumMenue(this);
  }
}
