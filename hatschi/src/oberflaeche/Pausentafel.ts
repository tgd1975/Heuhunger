import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import belegung from '../../daten/belegung.json';
import { TOUCH } from '../eingabe';
import { texte } from '../texte';
import { Auswahl } from '../../../gemeinsam/oberflaeche/Auswahl';

const B = 196;
const ZEILE = 14;

/** Weiter, Level neu, Menü und darunter die Tasten. */
export function zeigePause(szene: Phaser.Scene, zuZweit: boolean, tue: { weiter: () => void; neu: () => void; menue: () => void }): Auswahl {
  const legende = TOUCH ? [] : belegung.legende[zuZweit ? 'zuZweit' : 'allein'];
  const punkte = (['weiter', 'neu', 'menue'] as const).map((id) => ({ text: texte.pause[id], tue: tue[id] }));
  const listeY = 20;
  const legendeY = listeY + punkte.length * ZEILE + 7;
  const tafel = new Holztafel(szene, B, legendeY + (legende.length ? legende.length * 10 + 3 : 0));
  tafel.schreibe(6, texte.pause.titel, FARBE.tafel);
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
