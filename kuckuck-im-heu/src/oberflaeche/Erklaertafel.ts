import type * as Phaser from 'phaser';
import farben from '../../daten/farben.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { maleTaste, Tastaturbild } from '../darstellung/Tastaturbild';
import { finger, TOUCH, type Finger } from '../tasten';
import { texte } from '../texte';
import { Auswahl } from './Auswahl';

const B = 292;
const H = 142;
const KNOPF = { b: 90, h: 15 };

/** Vor der ersten Runde einer Stufe: worum es geht und welcher Finger wohin gehört. */
export function zeigeErklaerung(szene: Phaser.Scene, stufe: string, los: () => void, raus: () => void): void {
  const tafel = new Holztafel(szene, B, H);
  const { name } = texte.stufen[stufe as keyof typeof texte.stufen];
  tafel.schreibe(7, name, FARBE.tafel);
  tafel.schreibe(20, texte.erklaerung[stufe as keyof typeof texte.erklaerung]);

  const linie = szene.add.graphics();
  linie.fillStyle(FARBE.holzDunkel).fillRect(12, 51, B - 24, 1);
  tafel.add(linie);
  tafel.schreibe(57, TOUCH ? texte.ohne_tastatur : texte.linke_hand, FARBE.tafel);
  tafel.add(new Tastaturbild(szene, 44, 71, (t) => ({ farbe: Number(farben.finger[finger(t)]) })));
  (['ring', 'mittel', 'zeige'] as Finger[]).forEach((f, i) => {
    const y = 71 + i * 13;
    maleTaste(linie, 142, y, 11, 11, { farbe: Number(farben.finger[f]) });
    tafel.add(new Pixeltext(szene, 158, y + 2, texte.finger[f], FARBE.schrift));
  });

  const x = Math.round((B - KNOPF.b) / 2);
  const y = H - KNOPF.h - 7;
  const schliesse = (was: () => void) => () => {
    tafel.destroy();
    was();
  };
  new Auswahl(tafel, [{ x, y, ...KNOPF, tue: schliesse(los) }], schliesse(raus));
  tafel.schreibe(y + 4, texte.los);
}
