import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { TASTEN, type Taste } from '../regeln/typen';

export const RASTER = 20;
const TASTE = 18;
/** Die untere Reihe liegt auf jeder Tastatur etwas weiter rechts. */
const VERSATZ = 5;

export interface Anstrich {
  farbe: number;
  /** Punkte unter dem Buchstaben, damit es auch ohne Farbe zu lesen ist */
  punkte?: number;
}

/** Eine einzelne kleine Taste. */
export function maleTaste(g: Phaser.GameObjects.Graphics, x: number, y: number, b: number, h: number, a: Anstrich): void {
  g.fillStyle(FARBE.schrift).fillRect(x, y + 1, b, h - 2).fillRect(x + 1, y, b - 2, h);
  g.fillStyle(a.farbe).fillRect(x + 1, y + 1, b - 2, h - 4);
  const punkte = a.punkte ?? 0;
  const links = x + Math.round((b - (punkte * 3 - 1)) / 2);
  g.fillStyle(FARBE.schrift);
  for (let i = 0; i < punkte; i++) g.fillRect(links + i * 3, y + h - 6, 2, 2);
}

/** Q W E R und darunter A S D, jede Taste in ihrer Farbe. Ursprung oben links. */
export class Tastaturbild extends Phaser.GameObjects.Container {
  static readonly breite = 4 * RASTER - 2;
  static readonly hoehe = 2 * RASTER - 2;

  constructor(szene: Phaser.Scene, x: number, y: number, anstrich: (t: Taste) => Anstrich) {
    super(szene, x, y);
    const g = szene.add.graphics();
    this.add(g);
    TASTEN.forEach((t, i) => {
      const oben = i < 4;
      const tx = oben ? i * RASTER : VERSATZ + (i - 4) * RASTER;
      const ty = oben ? 0 : RASTER;
      const a = anstrich(t);
      maleTaste(g, tx, ty, TASTE, TASTE, a);
      this.add(new Pixeltext(szene, tx, ty + (a.punkte ? 3 : 5), t, FARBE.schrift).zentriere(tx + TASTE / 2));
    });
    szene.add.existing(this);
  }
}
