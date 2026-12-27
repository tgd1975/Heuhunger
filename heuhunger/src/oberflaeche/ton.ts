import { sichere, stand } from '../spielstand';
import { aktualisiereTon } from '../../../gemeinsam/ton';

const horcher = new Set<() => void>();

/** Schaltet den Ton um, von wo auch immer: Menü, Pause, Tonknopf oder Taste. */
export function schalteTon(): void {
  stand.ton = !stand.ton;
  sichere();
  aktualisiereTon();
  horcher.forEach((h) => h());
}

/** Ruft `tue` nach jedem Umschalten auf. Liefert die Funktion zum Abmelden. */
export function beiTonwechsel(tue: () => void): () => void {
  horcher.add(tue);
  return () => horcher.delete(tue);
}
