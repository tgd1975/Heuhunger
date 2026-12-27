import { lade, sichere } from '../../gemeinsam/speicher';
import { liesStand, vereine, type Tastenstand } from './regeln/statistik';

const NAME = 'kuckuck-im-heu';
/** Ältere Runden zählen jedes Mal nur noch halb. */
const VERBLASSEN = 0.5;

const stand = lade(NAME, {
  /** Meiste Punkte je Stufe */
  best: {} as Record<string, number>,
  /** Stufen, deren Erklärung schon zu sehen war */
  erklaert: [] as string[],
  /** Wie es je Taste bisher ging */
  tasten: {} as Partial<Tastenstand>,
});

export function bestleistung(stufe: string): number {
  return Number(stand.best[stufe]) || 0;
}

export function vorwissen(): Tastenstand {
  return liesStand(stand.tasten);
}

/** Merkt sich eine Runde. Liefert, ob es eine neue Bestleistung ist. */
export function merkeRunde(stufe: string, punkte: number, tasten: Tastenstand): boolean {
  const rekord = punkte > bestleistung(stufe);
  if (rekord) stand.best[stufe] = punkte;
  stand.tasten = vereine(vorwissen(), tasten, VERBLASSEN);
  sichere(NAME, stand);
  return rekord;
}

export function istErklaert(stufe: string): boolean {
  return stand.erklaert.includes(stufe);
}

export function merkeErklaerung(stufe: string): void {
  if (istErklaert(stufe)) return;
  stand.erklaert.push(stufe);
  sichere(NAME, stand);
}
