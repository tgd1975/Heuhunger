import type { Zufall } from '../src/uebung/zufall';

/** Immer dieselbe Zufallsfolge, damit Tests wiederholbar sind. */
export function zufallsfolge(saat = 1): Zufall {
  let a = saat;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Eine Uhr, die nur geht, wenn man sie stellt. */
export class Uhr {
  jetzt = 0;

  nach(ms: number): number {
    this.jetzt += ms;
    return this.jetzt;
  }
}
