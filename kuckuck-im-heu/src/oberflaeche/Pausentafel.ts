import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { texte } from '../texte';
import { Auswahl } from './Auswahl';

const B = 160;
const ZEILE = 17;

export function zeigePause(szene: Phaser.Scene, tue: { weiter: () => void; hilfe: () => void; neu: () => void; aufhoeren: () => void }): void {
  const punkte = [
    { text: texte.weiter, tue: tue.weiter },
    { text: texte.hilfe, tue: tue.hilfe },
    { text: texte.neu, tue: tue.neu },
    { text: texte.aufhoeren, tue: tue.aufhoeren },
  ];
  const tafel = new Holztafel(szene, B, 32 + punkte.length * ZEILE);
  tafel.schreibe(9, texte.pause, FARBE.tafel);
  const schliesse = (was: () => void) => () => {
    tafel.destroy();
    was();
  };
  const felder = punkte.map((p, i) => ({ x: 8, y: 24 + i * ZEILE, b: B - 16, h: ZEILE - 2, tue: schliesse(p.tue) }));
  new Auswahl(tafel, felder, { raus: schliesse(tue.weiter) });
  punkte.forEach((p, i) => tafel.schreibe(felder[i].y + 4, p.text));
}
