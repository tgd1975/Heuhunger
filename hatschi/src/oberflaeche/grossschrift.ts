import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';

const RAND = 0x223a5c;

/** Helle Schrift mit dunklem Rand, mittig um x. Die Breite steht danach in den Daten des Containers. */
export function schreibeGross(szene: Phaser.Scene, x: number, y: number, text: string, groesse: number, farbe: number = FARBE.hell): Phaser.GameObjects.Container {
  const teile: Pixeltext[] = [];
  const setze = (dx: number, dy: number, f: number): Pixeltext => {
    const t = new Pixeltext(szene, dx, dy, text, f).setScale(groesse);
    teile.push(t);
    return t;
  };
  for (const dx of [-1, 0, 1]) for (const dy of groesse > 1 ? [-1, 0, 1, 2] : [-1, 0, 1]) setze(dx, dy, RAND);
  const breite = setze(0, 0, farbe).breite * groesse;
  return szene.add.container(Math.round(x - breite / 2), y, teile).setData('breite', breite);
}
