import tasten from '../daten/tasten.json';
import type { Taste } from './regeln/typen';

export type Finger = 'ring' | 'mittel' | 'zeige';

const NACH_CODE = new Map(Object.entries(tasten).map(([t, { code }]) => [code, t as Taste]));

/** Zählt die Lage auf der Tastatur, nicht der Buchstabe: So passt es auf jeder Belegung. */
export function tasteZu(e: KeyboardEvent): Taste | undefined {
  return e.ctrlKey || e.metaKey || e.altKey ? undefined : NACH_CODE.get(e.code);
}

export function finger(t: Taste): Finger {
  return tasten[t].finger as Finger;
}

/** Handy und Tablet ohne Maus. Eine Tastatur kann trotzdem dranhängen. */
export const TOUCH = window.matchMedia('(pointer: coarse)').matches;
