import finger from '../../daten/finger.json';
import tastatur from '../../daten/tastatur.json';
import { gross } from '../uebung/zeichen';

export interface Tastenfeld {
  name: string;
  x: number;
  y: number;
  b: number;
  h: number;
}

const [sx, sy] = tastatur.schritt;
const r = tastatur.rand;

export const GEHAEUSE = { b: 15 * sx + 2 * r - 1, h: 5 * sy + 2 * r + 2 };

/** Gleiche Rechnung wie in werkzeuge/grafik/pfoten.py. */
export const tastenfelder: readonly Tastenfeld[] = tastatur.reihen.flatMap((reihe, zeile) => {
  let x = reihe.x;
  return reihe.tasten.map((t) => {
    const [name, breit] = typeof t === 'string' ? [t, 1] : [String(t[0]), Number(t[1])];
    const feld = { name, x: r + Math.round(x * sx), y: r + zeile * sy, b: Math.round(breit * sx) - 1, h: tastatur.kappe[1] };
    x += breit;
    return feld;
  });
});

/** Kappen zu einer Taste. Die Umschalttaste gibt es zweimal. */
export function kappenZu(taste: string): string[] {
  if (taste === 'umschalt') return ['umschalt', 'umschalt_rechts'];
  return [taste === ' ' ? 'leer' : taste];
}

const beschriftung: Record<string, string> = tastatur.beschriftung;

/** So steht eine Taste geschrieben, wenn sie allein gezeigt wird. */
export function tastentext(taste: string): string {
  return beschriftung[kappenZu(taste)[0]] ?? gross(taste);
}

/** Der nächstgelegene Finger, 0 kleiner Finger bis 4 Daumen. */
export function fingerZu(taste: string): { hand: 'links' | 'rechts'; finger: number } | undefined {
  for (const hand of ['links', 'rechts'] as const) {
    const nr = finger[hand].findIndex((tasten) => tasten.includes(taste));
    if (nr >= 0) return { hand, finger: nr };
  }
  return undefined;
}
