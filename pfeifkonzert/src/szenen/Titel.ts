import * as Phaser from 'phaser';
import { Auswahl } from '../../../gemeinsam/oberflaeche/Auswahl';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { imSpiel } from '../../../gemeinsam/rahmen/imSpiel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import ALLGEMEIN from '../../daten/texte/allgemein.json';
import { frischeSteuerung, menuesteuerung } from '../eingabe/menue';
import { musik } from '../klang';
import { frage, type Frage } from '../oberflaeche/Rueckfrage';
import { letzte, loesche, neueSaat, standVon } from '../spielstand';
import { neuerStand } from '../welt/stand';
import type { Wer } from '../welt/typen';

const B = 120;
const ZEILE = 15;

export class Titel extends Phaser.Scene {
  private auswahl!: Auswahl;
  private rueckfrage?: Frage;

  constructor() {
    super('titel');
  }

  create(): void {
    imSpiel(false);
    frischeSteuerung();
    musik.spiele('titel');
    this.rueckfrage = undefined;
    if (this.textures.exists('pk-titel')) this.add.image(0, 0, 'pk-titel').setOrigin(0);
    else {
      this.cameras.main.setBackgroundColor('#3a2e48');
      new Pixeltext(this, 0, 40, ALLGEMEIN.menue.titel, FARBE.hell).zentriere(160);
    }
    this.zeigeTafel();
  }

  private zeigeTafel(): void {
    const wer = letzte();
    const hat = wer !== undefined && standVon(wer) !== undefined;
    const punkte: { text: string; tue: () => void }[] = hat
      ? [
          { text: ALLGEMEIN.menue.weiter, tue: () => this.scene.start('wahl') },
          { text: ALLGEMEIN.menue.von_vorn, tue: () => this.fragVonVorn(wer) },
        ]
      : [{ text: ALLGEMEIN.menue.anfangen, tue: () => this.scene.start('wahl') }];
    const h = punkte.length * ZEILE + 9;
    const tafel = new Holztafel(this, B, h);
    tafel.setY(177 - h);
    const felder = punkte.map((p, i) => ({ x: 8, y: 5 + i * ZEILE, b: B - 16, h: ZEILE - 1, tue: p.tue }));
    this.auswahl = new Auswahl(tafel, felder);
    punkte.forEach((p, i) => tafel.schreibe(felder[i].y + 3, p.text));
  }

  private fragVonVorn(wer: Wer): void {
    this.rueckfrage = frage(this, ALLGEMEIN.menue.frage[wer], ALLGEMEIN.menue.frage.ja, {
      ja: () => {
        loesche(wer);
        this.scene.start('spiel', { wer, stand: neuerStand(neueSaat()) });
      },
      nein: () => (this.rueckfrage = undefined),
    });
  }

  override update(): void {
    const s = menuesteuerung();
    s.lies();
    (this.rueckfrage?.auswahl ?? this.auswahl).lies(s);
  }
}
