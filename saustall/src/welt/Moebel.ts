import daten from '../../daten/moebel.json';
import type { Leveldaten, Moebelart, Sorte, Spielart } from './typen';
import { WERTE } from './werte';

export interface Moebel {
  art: Moebelart;
  /** Was hineingehört. Unters Bett passt alles. */
  nimmt: Sorte | null;
  x: number;
  b: number;
}

/** Welche Möbel eine Seite des Zimmers hat. `rechts` gibt die gespiegelte Hälfte. */
export function stelleAuf(level: Leveldaten, art: Spielart, rechts: boolean): Moebel[] {
  const plan = daten[art === 'gegeneinander' ? 'halb' : 'allein'];
  return level.moebel.map((m) => {
    const { x, b } = plan[m];
    return { art: m, nimmt: daten.nimmt[m] as Sorte | null, x: rechts ? WERTE.zimmer.breite - x - b : x, b };
  });
}

/** Das Möbel, vor dem man steht. */
export function moebelBei(moebel: Moebel[], x: number): Moebel | undefined {
  return moebel.find((m) => x >= m.x && x <= m.x + m.b);
}
