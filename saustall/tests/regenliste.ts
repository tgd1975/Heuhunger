import type { Ereignis, Leveldaten, Spielart, Wer } from '../src/welt/typen';
import { Welt } from '../src/welt/Welt';

export const ARTEN: Spielart[] = ['allein', 'miteinander', 'gegeneinander'];

/** Alles, was an einem Tag an die Kante kommt: Schritt, Ding und Ort. Ohne Eingaben, der Regen hängt nicht davon ab. */
export function regenliste(level: Leveldaten, art: Spielart): string[] {
  return mitschrift(level, art, (e) => (e.art === 'wackelt' ? `${e.was} ${e.x.toFixed(2)}` : undefined));
}

/** Wie `regenliste`, dazu jede Ankündigung eines Störenfrieds. */
export function besuchsliste(level: Leveldaten, art: Spielart): string[] {
  return mitschrift(level, art, (e) => (e.art === 'wackelt' ? `${e.was} ${e.x.toFixed(2)}` : e.art === 'sauger' || e.art === 'polster' ? `${e.art} ${e.x.toFixed(2)}` : undefined));
}

function mitschrift(level: Leveldaten, art: Spielart, zeile: (e: Ereignis) => string | undefined): string[] {
  const wer: Wer[] = art === 'allein' ? ['muffin'] : ['muffin', 'brownie'];
  const welt = new Welt(level, wer, art);
  const liste: string[] = [];
  while (welt.phase !== 'tuer' && welt.zeit < 20000) {
    welt.schritt({});
    for (const e of welt.nimmEreignisse()) {
      const was = zeile(e);
      if (was) liste.push(`${welt.zeit} ${was}`);
    }
  }
  return liste;
}
