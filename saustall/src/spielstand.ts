import type { Wer } from '../../gemeinsam/figuren/wer';
import { lade, sichere } from '../../gemeinsam/speicher';
import { LEVEL } from './leveldaten';
import type { Urteil } from './welt/typen';

const NAME = 'saustall';

/** Wofür Punkte und Urteile gemerkt werden: je Figur allein und beide miteinander. */
export type Wertung = Wer | 'miteinander';

/** Felder und Kennungen der Tage nicht umbenennen, sonst ist der Fortschritt weg. */
const stand = lade(NAME, {
  /** Je Wertung und Tag die meisten Punkte */
  best: {} as Record<string, Record<string, number>>,
  /** Je Wertung und Tag das beste Urteil */
  urteile: {} as Record<string, Record<string, string>>,
  /** Tage und Anlässe, deren Hinweise schon erledigt sind. Dazu „steuerung-…“ je Runde, sobald die Steuerung erklärt ist */
  hinweise: [] as string[],
  /** Zu zweit: wer links sitzt */
  links: 'muffin' as string,
});

const RANG: Urteil[] = ['saustall', 'nagut', 'blitzblank'];

export function bestleistung(wer: Wertung, tag: string): number {
  return Number(stand.best[wer]?.[tag]) || 0;
}

export function bestesUrteil(wer: Wertung, tag: string): Urteil | undefined {
  return RANG.find((u) => u === stand.urteile[wer]?.[tag]);
}

/**
 * Ab NA GUT geht der nächste Tag auf. Offen ist auch, was man selbst schon geschafft oder mit Punkten gespielt hat: So
 * behält man seinen Donnerstag, wenn davor ein neuer Mittwoch dazukommt.
 */
export function offen(wer: Wertung, nr: number): boolean {
  const geschafft = (tag: string): boolean => (bestesUrteil(wer, tag) ?? 'saustall') !== 'saustall';
  return nr === 0 || geschafft(LEVEL[nr - 1].id) || geschafft(LEVEL[nr].id) || bestleistung(wer, LEVEL[nr].id) > 0;
}

/** Merkt Punkte und Urteil. Liefert, ob es mehr Punkte sind als je zuvor. */
export function merkeTag(wer: Wertung, tag: string, punkte: number, urteil: Urteil): boolean {
  const rekord = punkte > bestleistung(wer, tag);
  if (rekord) stand.best[wer] = { ...stand.best[wer], [tag]: punkte };
  if (RANG.indexOf(urteil) > RANG.indexOf(bestesUrteil(wer, tag) ?? 'saustall')) stand.urteile[wer] = { ...stand.urteile[wer], [tag]: urteil };
  sichere(NAME, stand);
  return rekord;
}

export function hinweisErledigt(id: string): boolean {
  return stand.hinweise.includes(id);
}

export function merkeHinweis(id: string): void {
  if (hinweisErledigt(id)) return;
  stand.hinweise.push(id);
  sichere(NAME, stand);
}

/** Zu zweit: erst wer links sitzt, dann wer rechts. */
export function sitzordnung(): [Wer, Wer] {
  return stand.links === 'brownie' ? ['brownie', 'muffin'] : ['muffin', 'brownie'];
}

export function tauscheSeiten(): void {
  stand.links = sitzordnung()[1];
  sichere(NAME, stand);
}
