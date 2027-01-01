import { zufallAus } from '../../../gemeinsam/zufall';
import type { Jux, Paar, Ruf, Wort, Zauber } from './typen';

/** 0 = C, D, E, F, G, A, H, 7 = hohes C */
export const BUCHSTABEN = 'CDEFGAHC';
export const PAARE: Paar[] = ['auf', 'hell', 'leicht', 'hart', 'laut'];
export const RUECKSEITE: Record<Paar, Zauber> = { auf: 'zu', hell: 'finster', leicht: 'schwer', hart: 'weich', laut: 'leise' };

/** Mit so vielen Tönen (ab C) wird gewürfelt: nur was man beim Lernen schon hat. */
const VORRAT: Record<Exclude<Paar, 'auf'>, number> = { hell: 3, leicht: 3, hart: 5, laut: 7 };
/** Der Pfiff, den alle Meerschweinchen können */
const KUEHLSCHRANKPFIFF = [0, 2, 1, 2];

/** Die Töne eines Worts, immer mit dem tiefen C */
const toene = (wort: string): number[] => [...wort.toUpperCase()].map((b) => BUCHSTABEN.indexOf(b));

const WOERTER: Wort[] = ['cafe', 'dach', 'chef'];
const JUX: Jux[] = ['haha', 'affe', 'gaga', 'cdef'];

export type Melodien = Record<Paar, number[]>;

const gleich = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((t, i) => t === b[i]);
const rueckwaerts = (m: readonly number[]): number[] => [...m].reverse();

/** Melodien, die nie gewürfelt werden: die besonderen Wörter und ihre Rückseiten. */
export const VERBOTEN: number[][] = [...WOERTER, ...JUX].flatMap((w) => [toene(w), rueckwaerts(toene(w))]);

/** Dieselbe Saat gibt dieselben Melodien. */
export function wuerfle(saat: number): Melodien {
  const zufall = zufallAus(saat);
  const vergeben = [KUEHLSCHRANKPFIFF, rueckwaerts(KUEHLSCHRANKPFIFF), ...VERBOTEN];
  const melodien = { auf: KUEHLSCHRANKPFIFF } as Melodien;
  for (const [paar, vorrat] of Object.entries(VORRAT) as [Exclude<Paar, 'auf'>, number][]) {
    let m: number[];
    do m = Array.from({ length: 4 }, () => Math.floor(zufall() * vorrat));
    while (gleich(m, rueckwaerts(m)) || vergeben.some((v) => gleich(v, m)));
    melodien[paar] = m;
    vergeben.push(m, rueckwaerts(m));
  }
  return melodien;
}

/** Die vier Töne einer Melodie, vorwärts oder rückwärts */
export function toeneVon(melodien: Melodien, zauber: Zauber): number[] {
  for (const paar of PAARE) {
    if (zauber === paar) return [...melodien[paar]];
    if (zauber === RUECKSEITE[paar]) return rueckwaerts(melodien[paar]);
  }
  return [];
}

export function paarVon(zauber: Zauber): Paar {
  return PAARE.find((p) => p === zauber || RUECKSEITE[p] === zauber)!;
}

/** Was vier gepfiffene Töne bedeuten */
export function erkenne(melodien: Melodien, gepfiffen: readonly number[]): Ruf {
  for (const paar of PAARE) {
    if (gleich(gepfiffen, melodien[paar])) return { art: 'zauber', zauber: paar };
    if (gleich(gepfiffen, rueckwaerts(melodien[paar]))) return { art: 'zauber', zauber: RUECKSEITE[paar] };
  }
  for (const wort of WOERTER) if (gleich(gepfiffen, toene(wort))) return { art: 'wort', wort };
  for (const jux of JUX) if (gleich(gepfiffen, toene(jux))) return { art: 'jux', jux };
  return { art: 'schief' };
}

/** Was auf welcher Doppelseite im Pfeifheft steht */
export const HEFTSEITEN: (Paar | 'woerter')[][] = [
  ['auf', 'hell', 'leicht'],
  ['hart', 'laut', 'woerter'],
];
