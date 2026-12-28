import { NICHTS, type Eingabe, type Eingaben, type Ereignis, type Leveldaten, type Wer } from '../src/welt/typen';
import { Welt } from '../src/welt/Welt';
import { zufallAus } from '../../gemeinsam/zufall';

export const ZEILEN = 22;
const LEER = `#${'.'.repeat(38)}#`;
const VOLL = '#'.repeat(40);

/** Ein leeres Bad mit Boden. `aenderungen`: Zeile und was darin steht. */
export function bad(aenderungen: Record<number, string> = {}, stroemung: Record<number, string> = {}): Leveldaten {
  const karte = Array.from({ length: ZEILEN }, (_, z) => (z === 0 || z === ZEILEN - 1 ? VOLL : LEER));
  karte[20] = setze(LEER, 3, 'M', 36, 'B');
  for (const [z, reihe] of Object.entries(aenderungen)) karte[Number(z)] = reihe.padEnd(40, '.');
  const strom = Array.from({ length: ZEILEN }, (_, z) => (stroemung[z] ?? '').padEnd(40, '.'));
  return { id: 'probe', name: 'Probe', bad: 'waschtisch', brett: 'holz', karte, stroemung: strom };
}

/** Ersetzt Zeichen in einer Reihe: setze(reihe, 3, 'M', 10, '===') */
export function setze(reihe: string, ...teile: (number | string)[]): string {
  let neu = reihe;
  for (let i = 0; i < teile.length; i += 2) {
    const [von, was] = [teile[i] as number, teile[i + 1] as string];
    neu = neu.slice(0, von) + was + neu.slice(von + was.length);
  }
  return neu;
}

export const reihe = (...teile: (number | string)[]): string => setze(LEER, ...teile);

export function druck(...tasten: ('links' | 'rechts' | 'runter' | 'sprung' | 'niesen')[]): Eingabe {
  const e = structuredClone(NICHTS);
  for (const t of tasten) e[t] = true;
  return e;
}

/** Wie `druck`, aber gerade erst gedrückt. */
export function tipp(...tasten: Parameters<typeof druck>): Eingabe {
  const e = druck(...tasten);
  e.neu = { sprung: e.sprung, niesen: e.niesen };
  return e;
}

export function neueWelt(level: Leveldaten, wer: Wer[] = ['muffin'], saat = 1): Welt {
  const welt = new Welt(level, wer, zufallAus(saat));
  // Ohne Lurch wäre das Level sofort geschafft. Wer nur Bewegung prüft, will das nicht.
  if (!welt.gegner.length && !level.bonus) welt.ablauf.schritt = () => {};
  return welt;
}

/** Lässt die Welt laufen und sammelt, was passiert. */
export function laufe(welt: Welt, schritte: number, eingaben: Eingaben | ((i: number) => Eingaben) = {}): Ereignis[] {
  const liste: Ereignis[] = [];
  for (let i = 0; i < schritte; i++) {
    welt.schritt(typeof eingaben === 'function' ? eingaben(i) : eingaben);
    liste.push(...welt.nimmEreignisse());
  }
  return liste;
}
