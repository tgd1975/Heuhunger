import type { Leveldaten, Spielart, Wer } from '../src/welt/typen';
import { Welt } from '../src/welt/Welt';

export const ARTEN: Spielart[] = ['allein', 'miteinander', 'gegeneinander'];

/** Alles, was an einem Tag an die Kante kommt: Schritt, Ding und Ort. Ohne Eingaben, der Regen hängt nicht davon ab. */
export function regenliste(level: Leveldaten, art: Spielart): string[] {
  const wer: Wer[] = art === 'allein' ? ['muffin'] : ['muffin', 'brownie'];
  const welt = new Welt(level, wer, art);
  const liste: string[] = [];
  while (welt.phase !== 'tuer' && welt.zeit < 20000) {
    welt.schritt({});
    for (const e of welt.nimmEreignisse()) if (e.art === 'wackelt') liste.push(`${welt.zeit} ${e.was} ${e.x.toFixed(2)}`);
  }
  return liste;
}
