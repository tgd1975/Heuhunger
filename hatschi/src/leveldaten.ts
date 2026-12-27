import reihenfolge from '../daten/level/reihenfolge.json';
import type { Leveldaten } from './welt/typen';

const alle = import.meta.glob<Leveldaten>('../daten/level/[0-9]*.json', { eager: true, import: 'default' });

/** Alle Level in Spielreihenfolge. */
export const LEVEL: Leveldaten[] = reihenfolge.map((nr) => alle[`../daten/level/${nr}.json`]);
