import { liesStimme } from './noten';
import type { Stueck, Zusaetze } from './typen';

const STIMMEN = ['melodie', 'begleitung', 'bass', 'klangstaebe', 'schlagwerk'] as const;

/** Die Noten, wie sie mit diesen Zusätzen gespielt werden. */
export function fassung(stueck: Stueck, zusaetze: Zusaetze): Stueck {
  const neu: Stueck = { ...stueck, tempo: zusaetze.tempo ?? stueck.tempo };
  if (zusaetze.melodie) neu.instrumente = { ...stueck.instrumente, melodie: zusaetze.melodie };
  if (zusaetze.schlagwerk) neu.schlagwerk = zusaetze.schlagwerk;
  const still = `-:${stueck.takt}`;
  for (const stimme of STIMMEN) {
    let takte = neu[stimme];
    if (!takte) continue;
    if (zusaetze.ohne?.includes(stimme)) takte = takte.map(() => still);
    neu[stimme] = takte.slice(0, zusaetze.bis);
  }
  return neu;
}

/** Wo eine Antwort der Klangstäbe beginnt (in Sechzehnteln): nach mindestens einem Takt ohne sie. */
export function antworten(stueck: Stueck): number[] {
  const stellen: number[] = [];
  let frei = -Infinity;
  for (const note of stueck.klangstaebe ? liesStimme(stueck.klangstaebe) : []) {
    if (note.start - frei >= stueck.takt) stellen.push(note.start);
    frei = note.start + note.laenge;
  }
  return stellen;
}
