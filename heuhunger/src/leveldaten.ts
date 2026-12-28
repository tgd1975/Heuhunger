import bewegung from '../daten/bewegung.json';
import garten from '../daten/garten.json';
import futter from '../daten/futter.json';
import pflanzen from '../daten/pflanzen.json';
import { statt } from '../daten/zuzweit.json';
import type { Leveldaten, Spieldaten } from './welt/typen';

export const spieldaten = { bewegung, futter, pflanzen } as Spieldaten;

export interface Leveltext {
  name: string;
  einleitung: string;
}

const dateien = import.meta.glob<unknown>(['../daten/level/*.json', '../daten/level-zuzweit/*.json'], { eager: true, import: 'default' });
const texte = import.meta.glob<Record<string, Leveltext>>('../daten/texte/level.json', { eager: true, import: 'default' });

export const alleLevel = new Map<string, Leveldaten>();
for (const [pfad, inhalt] of Object.entries(dateien)) {
  if (!pfad.endsWith('/reihenfolge.json')) alleLevel.set((inhalt as Leveldaten).id, inhalt as Leveldaten);
}

export const reihenfolge = (dateien['../daten/level/reihenfolge.json'] ?? {
  geschichte: ['1-1', '1-2', '1-3', '1-4', '2-1', '2-2', '2-3', '2-4', '3-1', '3-2', '3-3', '3-4', '4-1', '4-2', '4-3', '4-4'],
  garten: ['wiese', 'kleehang', 'lorbeerhecke'],
}) as { geschichte: string[]; garten: string[] };

const leveltexte = Object.values(texte)[0] ?? {};

export function leveltext(id: string): Leveltext {
  return leveltexte[id] ?? { name: id, einleitung: '' };
}

export function istGarten(id: string): boolean {
  return reihenfolge.garten.includes(id);
}

// --- Eigene Level zu zweit --------------------------------------------------------

const STATT: Record<string, string> = statt;
const ALLEIN = Object.fromEntries(Object.entries(STATT).map(([allein, zuZweit]) => [zuZweit, allein]));

/** Diese Level treten nur zu zweit an die Stelle eines Levels der Geschichte, der Reihe nach. */
export const nurZuZweit: string[] = Object.values(STATT);

/** Was zu zweit an dieser Stelle gespielt wird. */
export const fuerZwei = (id: string): string => STATT[id] ?? id;

/** Der Platz in der Geschichte. So heißt das Level auch auf Schildern: z1-2 steht dort als 1-2. */
export const platzVon = (id: string): string => ALLEIN[id] ?? id;

/** Das Gartenlevel, das nach diesem Level aufgeht. */
export function gartenNach(id: string): string | undefined {
  return garten.level.find((l) => l.nach === platzVon(id))?.id;
}

/** Das nächste Level der Geschichte, falls es eines gibt. */
export function naechstes(id: string, zuZweit: boolean): string | undefined {
  const platz = reihenfolge.geschichte.indexOf(platzVon(id));
  const folgt = platz < 0 ? undefined : reihenfolge.geschichte[platz + 1];
  return folgt && zuZweit ? fuerZwei(folgt) : folgt;
}
