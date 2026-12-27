export interface Notiz {
  name: string;
  /** Beginn und Länge in Sechzehnteln */
  start: number;
  laenge: number;
}

const HALBTON: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const VORZEICHEN: Record<string, number> = { '#': 1, b: -1, '': 0 };
const PAUSE = '-';

/** "A4" = 440 Hz. Internationale Namen: B ist das deutsche H, Bb das deutsche B. */
export function frequenz(name: string): number {
  const teile = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!teile) throw new Error(`Unbekannte Note: ${name}`);
  const halbtoene = HALBTON[teile[1]] + VORZEICHEN[teile[2]] + 12 * (Number(teile[3]) + 1);
  return 440 * 2 ** ((halbtoene - 69) / 12);
}

/** Liest Takte wie "C5:4 -:4 E5:8" und lässt Pausen weg. */
export function liesStimme(takte: string[]): Notiz[] {
  const notizen: Notiz[] = [];
  let start = 0;
  for (const wort of takte.join(' ').split(/\s+/)) {
    const [name, zahl] = wort.split(':');
    const laenge = Number(zahl);
    if (name !== PAUSE) notizen.push({ name, start, laenge });
    start += laenge;
  }
  return notizen;
}
