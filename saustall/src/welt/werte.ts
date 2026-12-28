import dinge from '../../daten/dinge.json';
import werte from '../../daten/werte.json';
import type { Fallart, Sorte } from './typen';

export const WERTE = werte;
export const DINGE = dinge.dinge as Record<string, { sorte: Sorte; fall: Fallart }>;
export const sorteVon = (was: string): Sorte => DINGE[was].sorte;
