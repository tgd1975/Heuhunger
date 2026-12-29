import type { Rechteck } from './typen';

export const KACHEL = 16;
const EPS = 0.01;

export function trifft(a: Rechteck, b: Rechteck): boolean {
  return a.x < b.x + b.b - EPS && a.x + a.b > b.x + EPS && a.y < b.y + b.h - EPS && a.y + a.h > b.y + EPS;
}

export const mitteX = (r: Rechteck): number => r.x + r.b / 2;
/** Steht etwas in diesen Zeilen der Karte? Ohne Angabe überall. */
export const inZeilen = (r: Rechteck, zeilen?: number[]): boolean => {
  const zeile = Math.floor((r.y + r.h - 1) / KACHEL);
  return !zeilen || (zeile >= zeilen[0] && zeile <= zeilen[1]);
};
export const unten = (r: Rechteck): number => r.y + r.h;
