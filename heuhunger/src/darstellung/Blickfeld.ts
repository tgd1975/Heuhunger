import type { Figurkoerper } from '../welt/Figurkoerper';

/** Ein Stück Welt, das gerade zu sehen ist, und wo es im Bild sitzt. */
export interface Ausschnitt {
  /** Linke obere Ecke in der Welt. */
  x: number;
  y: number;
  breite: number;
  /** Linker Rand im Bild. */
  bildX: number;
  /** 0 = ganz oben im Level, 1 = ganz unten. */
  senkrecht: number;
}

/** Führt die Kamera oder die Kameras. Allein gibt es einen Ausschnitt, zu zweit einen oder zwei. */
export interface Blickfeld {
  readonly ausschnitte: readonly Ausschnitt[];
  /** Der Ausschnitt, der dieser Figur folgt. */
  fuer(f: Figurkoerper): Ausschnitt;
  zeichne(dt: number, beben: { x: number; y: number }): void;
  loese(): void;
}

/** Steht `x` in einem der Ausschnitte, oder knapp daneben? */
export function sichtbar(ausschnitte: readonly Ausschnitt[], x: number, rand: number): boolean {
  return ausschnitte.some((a) => x >= a.x - rand && x <= a.x + a.breite + rand);
}
