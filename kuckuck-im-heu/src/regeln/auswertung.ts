import regeln from '../../daten/regeln.json';
import type { Runde } from './Runde';
import { mittlereZeit, type Tastenstand, type Tastenwert } from './statistik';
import { TASTEN, type Taste } from './typen';

const N = regeln.note;
export type Note = 'flott' | 'gehtso' | 'ueben' | 'offen';

export interface Ergebnis {
  punkte: number;
  treffer: number;
  verpasst: number;
  daneben: number;
  gesaugt: number;
  /** Anteil der Treffer an allem, was gedrückt oder verpasst wurde, 0 bis 1 */
  quote: number;
  mittelMs?: number;
  laengsteSerie: number;
  noten: Record<Taste, Note>;
  stand: Tastenstand;
}

export function note(wert: Tastenwert): Note {
  const versuche = wert.treffer + wert.fehler;
  if (!versuche) return 'offen';
  const ms = mittlereZeit([wert]) ?? Infinity;
  const fehler = wert.fehler / versuche;
  if (ms > N.uebenMs || fehler > N.uebenFehler) return 'ueben';
  return ms <= N.flottMs && fehler <= N.flottFehler ? 'flott' : 'gehtso';
}

export function werteAus(runde: Runde): Ergebnis {
  const { stand, punkte, daneben, gesaugt, laengsteSerie, verpasst } = runde;
  const treffer = TASTEN.reduce((s, t) => s + stand[t].treffer, 0);
  const alles = treffer + verpasst + daneben + gesaugt;
  return {
    punkte, treffer, verpasst, daneben, gesaugt, laengsteSerie, stand,
    quote: alles ? treffer / alles : 0,
    mittelMs: mittlereZeit(Object.values(stand)),
    noten: Object.fromEntries(TASTEN.map((t) => [t, note(stand[t])])) as Record<Taste, Note>,
  };
}
