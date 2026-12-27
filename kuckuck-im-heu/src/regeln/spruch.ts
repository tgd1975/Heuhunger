import type { Ergebnis } from './auswertung';
import type { Zufall } from './typen';

export type Lob = 'niemand' | 'rekord' | 'roboter' | 'daneben' | 'verpasst' | 'top' | 'gut' | 'gemuetlich';

/** Was an der Runde am meisten auffällt. */
export function lobart(e: Ergebnis, rekord: boolean): Lob {
  if (!e.treffer) return 'niemand';
  if (e.gesaugt >= 3) return 'roboter';
  if (e.daneben > e.treffer) return 'daneben';
  if (rekord) return 'rekord';
  if (e.verpasst > e.treffer) return 'verpasst';
  if (e.quote >= 0.9) return 'top';
  return e.quote >= 0.7 ? 'gut' : 'gemuetlich';
}

export function waehleSpruch(sprueche: Record<Lob, string[]>, art: Lob, zufall: Zufall): string {
  const auswahl = sprueche[art];
  return auswahl[Math.floor(zufall() * auswahl.length)];
}
