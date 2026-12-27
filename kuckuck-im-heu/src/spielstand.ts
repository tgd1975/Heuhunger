import { lade, sichere } from '../../gemeinsam/speicher';
import { SAETZE, Satz } from './regeln/Satz';
import { liesStand, vereine, type Tastenstand } from './regeln/statistik';
import type { Taste } from './regeln/typen';

const NAME = 'kuckuck-im-heu';
/** Ältere Runden zählen jedes Mal nur noch halb. */
const VERBLASSEN = 0.5;

/** „Kennung“ heißt überall: Satz, Leertaste und Stufe zusammen, siehe Satz.kennung. */
const stand = lade(NAME, {
  /** Meiste Punkte je Kennung */
  best: {} as Record<string, number>,
  /** Kennungen, deren Erklärung schon zu sehen war */
  erklaert: [] as string[],
  /** Bis 0.3.0: Tasten des ersten Satzes, alle Stufen zusammen. Wird nur noch gelesen. */
  tasten: {} as Record<string, unknown>,
  /** Wie es je Kennung und Taste bisher ging */
  schwaechen: {} as Record<string, unknown>,
  satz: SAETZE[0],
  leertaste: false,
});

export function bestleistung(kennung: string): number {
  return Number(stand.best[kennung]) || 0;
}

export function vorwissen(kennung: string, tasten: Taste[]): Tastenstand {
  const ersterSatz = !kennung.includes('/');
  return liesStand(stand.schwaechen[kennung] ?? (ersterSatz ? stand.tasten : undefined), tasten);
}

/** Merkt sich eine Runde. Liefert, ob es eine neue Bestleistung ist. */
export function merkeRunde(kennung: string, punkte: number, tasten: Tastenstand): boolean {
  const rekord = punkte > bestleistung(kennung);
  if (rekord) stand.best[kennung] = punkte;
  stand.schwaechen[kennung] = vereine(vorwissen(kennung, Object.keys(tasten)), tasten, VERBLASSEN);
  sichere(NAME, stand);
  return rekord;
}

export function istErklaert(kennung: string): boolean {
  return stand.erklaert.includes(kennung);
}

export function merkeErklaerung(kennung: string): void {
  if (istErklaert(kennung)) return;
  stand.erklaert.push(kennung);
  sichere(NAME, stand);
}

export function gewaehlterSatz(): string {
  return SAETZE.includes(stand.satz) ? stand.satz : SAETZE[0];
}

/** Blättert zum nächsten oder vorigen Tastensatz. */
export function blaettereSatz(schritt: 1 | -1): void {
  const nr = SAETZE.indexOf(gewaehlterSatz());
  stand.satz = SAETZE[(nr + schritt + SAETZE.length) % SAETZE.length];
  sichere(NAME, stand);
}

export function willLeertaste(): boolean {
  return stand.leertaste && Satz.kannLeertaste(gewaehlterSatz());
}

export function schalteLeertaste(): void {
  stand.leertaste = !stand.leertaste;
  sichere(NAME, stand);
}
