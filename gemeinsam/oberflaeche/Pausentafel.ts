import type * as Phaser from 'phaser';
import { Pixeltext } from '../schrift/Pixeltext';
import { Auswahl } from './Auswahl';
import { FARBE } from './farben';
import { Holztafel } from './Holztafel';

export interface Pausentexte {
  titel: string;
  weiter: string;
  neu: string;
  menue: string;
}

const B = 196;
const ZEILE = 14;

/** Weiter, neu, Menü und darunter die Tasten. Drei Spalten heißt zu zweit: was, links, rechts. */
export function zeigePause(szene: Phaser.Scene, texte: Pausentexte, legende: string[][], tue: { weiter: () => void; neu: () => void; menue: () => void }): Auswahl {
  const zuZweit = legende[0]?.length === 3;
  const punkte = (['weiter', 'neu', 'menue'] as const).map((id) => ({ text: texte[id], tue: tue[id] }));
  const listeY = 20;
  const legendeY = listeY + punkte.length * ZEILE + 7;
  const tafel = new Holztafel(szene, B, legendeY + (legende.length ? legende.length * 10 + 3 : 0));
  tafel.schreibe(6, texte.titel, FARBE.tafel);
  const schliesse = (was: () => void) => (): void => {
    tafel.destroy();
    was();
  };
  const felder = punkte.map((p, i) => ({ x: 40, y: listeY + i * ZEILE, b: B - 80, h: ZEILE - 1, tue: schliesse(p.tue) }));
  const auswahl = new Auswahl(tafel, felder, schliesse(tue.weiter));
  punkte.forEach((p, i) => tafel.schreibe(felder[i].y + 2, p.text));
  if (legende.length) tafel.add(szene.add.graphics().fillStyle(FARBE.holzDunkel).fillRect(10, legendeY - 4, B - 20, 1));
  const spalten = zuZweit ? [14, 74, 134] : [14, 74];
  legende.forEach((zeile, i) =>
    zeile.forEach((wort, s) => tafel.add(new Pixeltext(szene, spalten[s], legendeY + i * 10, wort, s && !(zuZweit && !i) ? FARBE.schrift : FARBE.tafel))),
  );
  return auswahl;
}
