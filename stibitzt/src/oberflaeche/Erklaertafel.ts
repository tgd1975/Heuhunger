import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import type { Griffart } from '../regeln/typen';
import { texte } from '../texte';
import { Auswahl } from './Auswahl';

const B = 292;
const H = 110;
const KNOPF = { b: 90, h: 15 };

/** Vor der ersten Runde mit einem Griff: worum es geht und was der Lärm bedeutet. */
export function zeigeErklaerung(szene: Phaser.Scene, griff: Griffart, los: () => void, raus: () => void): void {
  const tafel = new Holztafel(szene, B, H);
  tafel.schreibe(8, texte.griffe[griff].name, FARBE.tafel);
  tafel.schreibe(22, texte.erklaerung[griff]);
  tafel.add(szene.add.graphics().fillStyle(FARBE.holzDunkel).fillRect(12, 54, B - 24, 1));
  const eigener = (texte.laerm_bei as Partial<Record<Griffart, string[]>>)[griff];
  tafel.schreibe(61, eigener ?? texte.laerm, FARBE.tafel);
  const x = Math.round((B - KNOPF.b) / 2);
  const y = H - KNOPF.h - 6;
  const schliesse = (was: () => void) => () => {
    tafel.destroy();
    was();
  };
  new Auswahl(tafel, [{ x, y, ...KNOPF, tue: schliesse(los) }], { raus: schliesse(raus) });
  tafel.schreibe(y + 4, texte.los);
}
