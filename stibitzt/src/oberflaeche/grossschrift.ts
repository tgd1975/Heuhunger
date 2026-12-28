import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';

/** Helle Schrift mit dunklem Rand, mittig um x. */
export function schreibeGross(
  szene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  groesse: number,
  farbe: number = FARBE.hell,
): Phaser.GameObjects.Container {
  const teile: Pixeltext[] = [];
  const zeile = (dx: number, dy: number, f: number): number => {
    const t = new Pixeltext(szene, dx, dy, text, f).setScale(groesse);
    teile.push(t);
    return t.breite * groesse;
  };
  for (const dx of [-1, 0, 1]) for (const dy of groesse > 1 ? [-1, 0, 1, 2] : [-1, 0, 1]) zeile(dx, dy, FARBE.schrift);
  const breite = zeile(0, 0, farbe);
  return szene.add.container(Math.round(x - breite / 2), y, teile);
}
