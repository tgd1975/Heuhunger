import type { Rechteck } from './typen';

export const KACHEL = 16;
const EPS = 0.01;

export function trifft(a: Rechteck, b: Rechteck): boolean {
  return a.x < b.x + b.b - EPS && a.x + a.b > b.x + EPS && a.y < b.y + b.h - EPS && a.y + a.h > b.y + EPS;
}

export const mitteX = (r: Rechteck): number => r.x + r.b / 2;
export const unten = (r: Rechteck): number => r.y + r.h;
