import type { Wer } from '../../gemeinsam/figuren/wer';
import { gesamtliste, platzFuer, trageEin, type Eintrag } from '../../gemeinsam/rangliste';
import { lade, sichere } from '../../gemeinsam/speicher';
import { LEVEL } from './leveldaten';
import type { Urteil } from './welt/typen';

const NAME = 'saustall';
export const PLAETZE = 5;

/** Wofür Punkte, Urteile und Bestenlisten gemerkt werden: je Figur allein und beide miteinander. */
export type Wertung = Wer | 'miteinander';

/** Felder und Kennungen der Tage nicht umbenennen, sonst ist der Fortschritt weg. */
const stand = lade(NAME, {
  /** Je Wertung und Tag die meisten Punkte */
  best: {} as Record<string, Record<string, number>>,
  /** Je Wertung und Tag das beste Urteil */
  urteile: {} as Record<string, Record<string, string>>,
  /** Je Wertung und Tag die Bestenliste. Sie beginnt leer, auch wenn es schon `best` gibt. */
  listen: {} as Record<string, Record<string, Eintrag[]>>,
  /** Zuletzt eingetippte Namen, allein und zu zweit */
  name: '',
  nameZuZweit: '',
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

/** Die Punkte der ganzen Woche: von jedem Tag die meisten */
export function wochensumme(wer: Wertung): number {
  return LEVEL.reduce((summe, l) => summe + bestleistung(wer, l.id), 0);
}

// --- Bestenlisten --------------------------------------------------------------------

export function liste(wer: Wertung, tag: string): Eintrag[] {
  const l = stand.listen[wer]?.[tag];
  return Array.isArray(l) ? l : [];
}

/** Über alle Tage: je Name sein bestes Ergebnis von jedem Tag, zusammengezählt */
export function gesamt(wer: Wertung): Eintrag[] {
  return gesamtliste(Object.fromEntries(LEVEL.map((l) => [l.id, liste(wer, l.id)])), PLAETZE);
}

/** Trägt ein, wenn es reicht, und liefert den Platz (ab 1), sonst 0. */
export function merkeEintrag(wer: Wertung, tag: string, eintrag: Eintrag): number {
  const platz = platzFuer(liste(wer, tag), eintrag.punkte, PLAETZE);
  if (!platz) return 0;
  stand.listen[wer] = { ...stand.listen[wer], [tag]: trageEin(liste(wer, tag), eintrag, PLAETZE) };
  sichere(NAME, stand);
  return platz;
}

/** Den eben gemachten Eintrag umbenennen. */
export function benenneUm(wer: Wertung, tag: string, platz: number, name: string): void {
  const eintrag = liste(wer, tag)[platz - 1];
  if (!eintrag) return;
  eintrag.name = name;
  sichere(NAME, stand);
}

export function letzterName(wer: Wertung): string {
  return wer === 'miteinander' ? stand.nameZuZweit : stand.name;
}

export function merkeName(wer: Wertung, name: string): void {
  stand[wer === 'miteinander' ? 'nameZuZweit' : 'name'] = name;
  sichere(NAME, stand);
}

// --- Sonstiges -----------------------------------------------------------------------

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
