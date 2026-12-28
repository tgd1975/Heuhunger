import regeln from '../../daten/regeln.json';
import { klemme } from './rechnen';
import type { Griffart } from './typen';
import { WERTE } from './werte';

const P = regeln.punkte;

/** Zuschlag, wächst alle paar gelungene Stücke in Folge. */
export function serienbonus(serie: number): number {
  return Math.min(P.serieHoechstens, Math.floor(serie / P.serieJe) * P.serieBonus);
}

/** Jedes Stück zählt etwas, ein kniffliges und ein flottes mehr. */
export function stueckpunkte(griff: Griffart, ms: number, schwierigkeit: number, serie: number): number {
  const { schnellMs, langsamMs } = WERTE[griff];
  const flott = 1 - klemme((ms - schnellMs) / (langsamMs - schnellMs), 0, 1);
  return Math.round((P.grund + P.schwer * schwierigkeit + P.flott * flott) / P.rundung) * P.rundung + serienbonus(serie);
}
