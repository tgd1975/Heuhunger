import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import type { Kappe, Satz } from '../regeln/Satz';
import type { Taste } from '../regeln/typen';
import { Tastenzeichen } from './Tastenzeichen';

const RASTER = 20;
const MASS: Record<Kappe, { b: number; h: number }> = { schmal: { b: 18, h: 18 }, breit: { b: 24, h: 18 }, leer: { b: 62, h: 14 } };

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
  // Auf der breiten Leertaste stehen die Punkte neben dem Wort, sonst darunter.
  const breit = b >= 2 * MASS.schmal.b;
  const links = breit ? x + b - 4 - punkte * 3 : x + Math.round((b - (punkte * 3 - 1)) / 2);
  g.fillStyle(FARBE.schrift);
  for (let i = 0; i < punkte; i++) g.fillRect(links + i * 3, y + (breit ? h / 2 - 2 : h - 6), 2, 2);
}

/** Die Tasten eines Satzes, so wie sie am Tisch liegen, jede in ihrer Farbe. Ursprung oben links. */
export class Tastaturbild extends Phaser.GameObjects.Container {
  readonly breite: number;

  constructor(szene: Phaser.Scene, x: number, y: number, satz: Satz, anstrich: (t: Taste) => Anstrich) {
    super(szene, x, y);
    const g = szene.add.graphics();
    this.add(g);
    let breite = 0;
    for (const t of satz.tasten) {
      const { raster, kappe = 'schmal' } = satz.angaben[t];
      const { b, h } = MASS[kappe];
      const [tx, ty] = raster.map((r) => Math.round(r * RASTER));
      const a = anstrich(t);
      maleTaste(g, tx, ty, b, h, a);
      // Für die Punkte rückt das Zeichen hinauf, auf der Leertaste zur Seite.
      const seite = a.punkte && kappe === 'leer' ? 7 : 0;
      const hinauf = a.punkte && !seite ? 4 : 1;
      this.add(new Tastenzeichen(szene, tx + b / 2 - seite, ty + h / 2 - hinauf, t, false));
      breite = Math.max(breite, tx + b);
    }
    this.breite = breite;
    szene.add.existing(this);
  }
}
