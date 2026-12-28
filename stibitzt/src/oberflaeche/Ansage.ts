import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import { texte } from '../texte';
import type { Griffart } from '../regeln/typen';
import { schreibeGross } from './grossschrift';

const A = ansicht.ansage;

/** Beim Wechsel im großen Coup: groß, was jetzt dran ist, und darunter, was zu tun ist. */
export function sageAn(szene: Phaser.Scene, art: Griffart): Phaser.GameObjects.Container {
  const { name, text } = texte.griffe[art];
  const mitte = szene.scale.width / 2;
  const zeilen = [schreibeGross(szene, mitte, A.y, name, A.groesse), schreibeGross(szene, mitte, A.textY, text, 1)];
  // Über den Zahlen, die vom letzten Stück noch aufsteigen.
  return szene.add.container(0, 0, zeilen).setDepth(ansicht.ebenen.zahlen + 2);
}
