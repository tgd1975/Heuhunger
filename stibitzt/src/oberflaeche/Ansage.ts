import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import type { Griffart } from '../regeln/typen';
import { texte } from '../texte';

const A = ansicht.ansage;

/** Beim Wechsel im großen Coup: auf einem Brett groß, was jetzt dran ist, und darunter, was zu tun ist. */
export function sageAn(szene: Phaser.Scene, art: Griffart): Phaser.GameObjects.Container {
  const mitte = szene.scale.width / 2;
  const name = new Pixeltext(szene, 0, A.y + A.nameY, texte.griffe[art].name, FARBE.schrift).setScale(A.groesse);
  name.setX(Math.round(mitte - (name.breite * A.groesse) / 2));
  const text = new Pixeltext(szene, 0, A.y + A.textY, texte.griffe[art].text, FARBE.schrift).zentriere(mitte);
  const breit = Math.max(name.breite * A.groesse, text.breite) + 2 * A.rand;
  const brett = szene.add.graphics();
  maleHolz(brett, Math.round(mitte - breit / 2), A.y, breit, A.hoehe);
  // Über den Zahlen, die vom letzten Stück noch aufsteigen.
  return szene.add.container(0, 0, [brett, name, text]).setDepth(ansicht.ebenen.zahlen + 2);
}
