import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';

/** Kleines helles Schild mit Rand, mittig um seinen Ort. */
export class Schildchen extends Phaser.GameObjects.Container {
  constructor(szene: Phaser.Scene, x: number, y: number, text: string, grund: number = FARBE.blase) {
    super(szene, x, y);
    const zeile = new Pixeltext(szene, 0, -3, text, FARBE.schrift).zentriere(0);
    const b = zeile.breite + 8;
    const links = -Math.round(b / 2);
    const g = szene.add.graphics();
    g.fillStyle(FARBE.blaseRand).fillRect(links + 1, -7, b - 2, 15).fillRect(links, -6, b, 13);
    g.fillStyle(grund).fillRect(links + 1, -6, b - 2, 13);
    this.add([g, zeile]);
    szene.add.existing(this);
  }
}
