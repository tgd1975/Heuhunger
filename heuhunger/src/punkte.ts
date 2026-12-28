import werte from '../daten/punkte.json';
import type { Welt } from './welt/Welt';

const SOLL: Record<string, number> = { ...werte.zeit.sollSekunden, ...werte.zeit.sollSekundenZuZweit };

export interface Levelpunkte {
  gesammelt: number;
  unerwischt: number;
  zeit: number;
  summe: number;
}

/** Was ein Level der Geschichte wert ist. Die Zeit bringt nur wenig, damit Ausprobieren nicht bestraft wird. */
export function levelpunkte(welt: Welt): Levelpunkte {
  const gesammelt = welt.zaehle('salat').da * werte.salat + welt.zaehle('leckerli').da * werte.leckerli;
  const soll = SOLL[welt.level.id] ?? 0;
  const unerwischt = welt.erwischt === 0 ? werte.unerwischt : 0;
  const zeit = Math.max(0, Math.round((soll - welt.zeit) * werte.zeit.jeSekunde));
  return { gesammelt, unerwischt, zeit, summe: gesammelt + unerwischt + zeit };
}
