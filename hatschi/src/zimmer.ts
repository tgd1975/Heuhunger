import daten from '../daten/zimmer.json';
import { LEVEL } from './leveldaten';

export const ZIMMER = daten.zimmer;
export type Zimmer = (typeof ZIMMER)[number];

/** In welchem Zimmer ein Level liegt. Das Heu-Zimmer borgt sich die Farben vom Vorzimmer. */
export function zimmerVon(id: string): Zimmer {
  return ZIMMER.find((z) => z.level.includes(id)) ?? ZIMMER[1];
}

/** Ein paar Level haben ihr eigenes Stück, sonst spielt das vom Zimmer. */
export function musikFuer(id: string): string {
  return (daten.eigeneMusik as Record<string, string>)[id] ?? zimmerVon(id).musik;
}

export interface Tuerort {
  /** Nummer des Levels, oder -1, wenn es das noch nicht gibt */
  nr: number;
  /** Fortlaufend über alle Zimmer, ab 1 */
  schild: number;
  x: number;
  y: number;
}

/** Alle Türen auf der Karte, Punkt unten in der Mitte. */
export const TUEREN: Tuerort[] = ZIMMER.flatMap((z, i) =>
  z.level.map((id, n) => ({
    nr: LEVEL.findIndex((l) => l.id === id),
    schild: i * z.level.length + n + 1,
    x: z.x + daten.tuer.erste + n * daten.tuer.abstand,
    y: z.y + z.h - daten.tuer.ueberBoden - 2,
  })),
);
