import reihenfolge from '../daten/level/reihenfolge.json';
import type { Leveldaten } from './welt/typen';

const alle = import.meta.glob<Leveldaten>(['../daten/level/*.json', '!**/reihenfolge.json'], { eager: true, import: 'default' });

/** Alle Tage in Spielreihenfolge. */
export const LEVEL: Leveldaten[] = reihenfolge.map((id) => alle[`../daten/level/${id}.json`]);
