/** Alles, was man im Spiel oder in Menüs drücken kann. */
export type Taste =
  | 'links' | 'rechts' | 'hoch' | 'runter'
  | 'sprung' | 'sinn' | 'fressen' | 'wechsel' | 'pfiff'
  | 'pause' | 'ok' | 'zurueck';

export type Geraet = 'tastatur' | 'gamepad' | 'touch';

/**
 * Eine Eingabequelle. Eine Steuerung fasst beliebig viele davon zusammen;
 * zu zweit hat jede Person ihre eigene Steuerung mit eigener Quelle.
 */
export interface Quelle {
  readonly geraet: Geraet;
  /** Einmal pro Bild vor dem Auslesen. */
  aktualisiere(): void;
  /** Gerade gedrückt. */
  readonly gehalten: ReadonlySet<Taste>;
  /** Seit dem letzten Aufruf neu gedrückt, auch wenn schon wieder losgelassen. */
  nimmFrische(): Taste[];
}
