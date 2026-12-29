import dinge from '../../daten/dinge.json';
import werte from '../../daten/werte.json';
import type { Fallart, Sorte } from './typen';

export const WERTE = werte;
/** `lebt`: Sie bleibt nicht im Korb und läuft am Boden davon. */
export const DINGE = dinge.dinge as Record<string, { sorte: Sorte; fall: Fallart; lebt?: boolean }>;
export const sorteVon = (was: string): Sorte => DINGE[was].sorte;
