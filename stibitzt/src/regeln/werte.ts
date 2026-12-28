import knacken from '../../daten/arten/knacken.json';
import kurbeln from '../../daten/arten/kurbeln.json';
import leuchten from '../../daten/arten/leuchten.json';
import schleichen from '../../daten/arten/schleichen.json';
import schnappen from '../../daten/arten/schnappen.json';
import tragen from '../../daten/arten/tragen.json';
import type { Griffart } from './typen';

interface Schwellen {
  flott: number;
  ueben: number;
}

/** Was Runde, Auswertung und Ergebnistafel von jeder Spielart wissen müssen. */
export interface Artwerte {
  /** Bis hier gibt es die volle Flott-Zulage, ab langsamMs keine */
  schnellMs: number;
  langsamMs: number;
  note: { ruhe: Schwellen; tempoMs: Schwellen };
  /** Die Zeilen der Ergebnistafel unter den geholten Stücken */
  zeilen: string[];
  /** Wird das Gemüse gleich verspeist */
  frisst?: boolean;
  /** Ist ein Fiepen auch ein Fehlversuch */
  fiepZaehlt?: boolean;
}

/** Je Spielart eine Datei unter daten/arten/ */
export const WERTE: Record<Griffart, Artwerte> = { schnappen, schleichen, tragen, leuchten, knacken, kurbeln };
