import type { Ereignis } from '../regeln/typen';

/** Zeichnet, was zu einem Griff am Tisch liegt. */
export interface Griffbild {
  aktualisiere(ms: number): void;
  reagiere(e: Ereignis): void;
  /** Alles wieder weg, der Tisch darunter kommt zum Vorschein. */
  raeume(): void;
}
