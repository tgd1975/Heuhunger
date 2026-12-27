import daten from '../../daten/werte.json';

export const WERTE = daten;
export const FELD = daten.feld.groesse;
export const BREIT = daten.feld.spalten * FELD;
export const HOCH = daten.feld.zeilen * FELD;
