import { abstand } from './rechnen';
import type { Ort } from './typen';

/** Catmull-Rom: ein Wert zwischen b und c, t von 0 bis 1. a davor und d danach geben die Richtung vor. */
export function catmullRom(a: number, b: number, c: number, d: number, t: number): number {
  return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
}

/** Die Weglänge vom Anfang bis zu jedem Punkt. Der letzte Wert ist die ganze Länge. */
export function weglaengen(punkte: Ort[]): number[] {
  const bis = [0];
  for (let i = 1; i < punkte.length; i++) bis.push(bis[i - 1] + abstand(punkte[i - 1], punkte[i]));
  return bis;
}
