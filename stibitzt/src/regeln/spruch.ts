import type { Ergebnis } from './auswertung';
import { eines } from './rechnen';
import type { Zufall } from './typen';
import { WERTE } from './werte';

export type Lob = 'nichts' | 'rekord' | 'laut' | 'entwischt' | 'top' | 'gut' | 'gemuetlich';

/** Was an der Runde am meisten auffällt. */
export function lobart(e: Ergebnis, rekord: boolean): Lob {
  if (!e.stuecke) return 'nichts';
  // Allein zählt jedes Fiepen oder keines, im Coup nur die, die ein Fehlversuch waren.
  const fiepFehler = e.griff === 'coup' ? e.vergeigt : WERTE[e.griff].fiepZaehlt ? e.gefiept : 0;
  if (e.geklirrt + fiepFehler > e.stuecke) return 'laut';
  if (rekord) return 'rekord';
  if (e.entwischt > e.stuecke) return 'entwischt';
  if (e.quote >= 0.9 && !e.geklirrt && !e.gefiept) return 'top';
  return e.quote >= 0.7 ? 'gut' : 'gemuetlich';
}

export function waehleSpruch(sprueche: Record<Lob, string[]>, art: Lob, zufall: Zufall): string {
  return eines(sprueche[art], zufall);
}
