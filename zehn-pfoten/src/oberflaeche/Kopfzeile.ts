import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { BREITE } from '../../../gemeinsam/rahmen/spiel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { t } from './texte';

const BALKEN = 70;

/** Oben: Knopf zurück (auch mit Esc), Text in der Mitte, Fortschritt als Halm, der wächst. */
export class Kopfzeile {
  private readonly text: Pixeltext;
  private readonly balken: Phaser.GameObjects.Graphics;

  constructor(szene: Phaser.Scene, zurueck: () => void, text = '') {
    const brett = szene.add.graphics().setDepth(500);
    maleHolz(brett, 4, 3, 25, 13);
    new Pixeltext(szene, 11, 5, t('zurueck'), FARBE.schrift).setDepth(500);
    szene.add.zone(0, 0, 40, 22).setOrigin(0).setInteractive({ cursor: 'pointer' }).on('pointerup', zurueck);
    this.text = new Pixeltext(szene, 0, 6, text, FARBE.schrift).setDepth(500).zentriere(BREITE / 2);
    this.balken = szene.add.graphics().setDepth(500);
  }

  schreibe(text: string): void {
    this.text.setze(text).zentriere(BREITE / 2);
  }

  rueckeNachLinks(x: number): void {
    this.text.setX(x);
  }

  /** Rechtes Ende des Textes. */
  get ende(): number {
    return this.text.x + this.text.breite;
  }

  /** Anteil von 0 bis 1. */
  zeigeFortschritt(anteil: number): void {
    const x = BREITE - BALKEN - 5;
    const voll = Math.round((BALKEN - 2) * Math.min(1, anteil));
    this.balken.clear().fillStyle(FARBE.schrift).fillRect(x, 6, BALKEN, 7).fillStyle(FARBE.auswahl).fillRect(x + 1, 7, BALKEN - 2, 5);
    this.balken.fillStyle(FARBE.salatDunkel).fillRect(x + 1, 7, voll, 5).fillStyle(FARBE.salatHell).fillRect(x + 1, 7, voll, 2);
  }
}
