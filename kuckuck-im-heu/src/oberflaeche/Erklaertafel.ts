import type * as Phaser from 'phaser';
import farben from '../../daten/farben.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { maleTaste, Tastaturbild } from '../darstellung/Tastaturbild';
import type { Finger, Satz } from '../regeln/Satz';
import { TOUCH } from '../tasten';
import { texte } from '../texte';
import { Auswahl } from './Auswahl';

const B = 292;
const H = 146;
/** Höhe von Tastaturbild und Fingerliste auf der Tafel */
const BILD_Y = 69;
const LISTE_X = 186;
const KNOPF = { b: 90, h: 15 };

/** Vor der ersten Runde einer Stufe: worum es geht und welcher Finger wohin gehört. */
export function zeigeErklaerung(szene: Phaser.Scene, stufe: string, satz: Satz, los: () => void, raus: () => void): void {
  const tafel = new Holztafel(szene, B, H);
  const { name } = texte.stufen[stufe as keyof typeof texte.stufen];
  tafel.schreibe(7, name, FARBE.tafel);
  tafel.schreibe(20, texte.erklaerung[stufe as keyof typeof texte.erklaerung]);

  const linie = szene.add.graphics();
  linie.fillStyle(FARBE.holzDunkel).fillRect(12, 50, B - 24, 1);
  tafel.add(linie);
  tafel.schreibe(55, TOUCH ? texte.ohne_tastatur : texte.saetze[satz.id as keyof typeof texte.saetze].hand, FARBE.tafel);
  const bild = new Tastaturbild(szene, 0, BILD_Y, satz, (t) => ({ farbe: Number(farben.finger[satz.angaben[t].finger]) }));
  bild.setX(LISTE_X - 24 - bild.breite);
  tafel.add(bild);
  const finger: Finger[] = ['ring', 'mittel', 'zeige'];
  if (satz.mitLeertaste) finger.push('daumen');
  finger.forEach((f, i) => {
    const y = BILD_Y + i * 13;
    maleTaste(linie, LISTE_X, y, 11, 11, { farbe: Number(farben.finger[f]) });
    tafel.add(new Pixeltext(szene, LISTE_X + 16, y + 2, texte.finger[f], FARBE.schrift));
  });

  const x = Math.round((B - KNOPF.b) / 2);
  const y = H - KNOPF.h - 5;
  const schliesse = (was: () => void) => () => {
    tafel.destroy();
    was();
  };
  new Auswahl(tafel, [{ x, y, ...KNOPF, tue: schliesse(los) }], { raus: schliesse(raus) });
  tafel.schreibe(y + 4, texte.los);
}
