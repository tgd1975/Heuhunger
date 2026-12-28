import { lade, sichere } from '../../gemeinsam/speicher';
import type { Ergebnis, Note } from './regeln/auswertung';
import type { Rundenart } from './regeln/typen';

const NAME = 'stibitzt';

const stand = lade(NAME, {
  /** Meiste Punkte je Rundenart: die Griffe und der große Coup */
  best: {} as Record<string, number>,
  /** Note der letzten Runde je Rundenart */
  noten: {} as Record<string, string>,
  /** Schwierigkeit am Ende der letzten Runde je Rundenart, 0 bis 1 */
  koennen: {} as Record<string, number>,
  /** Rundenarten, deren Erklärung schon zu sehen war */
  erklaert: [] as string[],
  /** Die Geschichte war schon zu sehen */
  vorspann: false,
});

export function bestleistung(griff: Rundenart): number {
  return Number(stand.best[griff]) || 0;
}

export function letzteNote(griff: Rundenart): Note | undefined {
  const note = stand.noten[griff];
  return note === 'flott' || note === 'gehtso' || note === 'ueben' ? note : undefined;
}

export function koennen(griff: Rundenart): number {
  return Number(stand.koennen[griff]) || 0;
}

/** Merkt sich eine Runde. Liefert, ob es eine neue Bestleistung ist. */
export function merkeRunde(e: Ergebnis): boolean {
  const rekord = e.punkte > bestleistung(e.griff);
  if (rekord) stand.best[e.griff] = e.punkte;
  stand.noten[e.griff] = e.note;
  stand.koennen[e.griff] = e.koennen;
  sichere(NAME, stand);
  return rekord;
}

export function istErklaert(griff: Rundenart): boolean {
  return stand.erklaert.includes(griff);
}

export function merkeErklaerung(griff: Rundenart): void {
  if (istErklaert(griff)) return;
  stand.erklaert.push(griff);
  sichere(NAME, stand);
}

export function kenntVorspann(): boolean {
  return stand.vorspann;
}

export function merkeVorspann(): void {
  stand.vorspann = true;
  sichere(NAME, stand);
}
