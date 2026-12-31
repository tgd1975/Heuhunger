import type { Welt } from '../../welt/Welt';
import type { Dingstand } from '../typen';

/**
 * Die Krähen sind nie starr: Jede hat ihren eigenen Takt, sie tritt von einem Fuß auf den anderen, senkt den
 * Kopf, tippt beim Anstehen und schimpft im Schnee.
 */
export type Haltung = 'haus' | 'zieht' | 'sitzt' | 'ansteht';

export interface Kraehe {
  /** 1 und 2 sind die kleinen, 3 ist die große. */
  nr: 1 | 2 | 3;
  x: number;
  y: number;
}

export function kraehe(w: Welt, k: Kraehe, haltung: Haltung, mitG = false): Dingstand {
  const t = w.t + k.nr * 67;
  const gross = k.nr === 3;
  // Ein kleiner Hupfer alle paar Sekunden, dazwischen das Gewicht verlagern
  const hupfer = t % (170 + k.nr * 23) < 9 ? 2 : 0;
  const schritt = Math.floor(t / (58 + k.nr * 9)) % 3 === 0 ? 1 : 0;
  let zustand: string;
  if (haltung === 'sitzt') zustand = gross ? 'gross-sitzt' : Math.floor(t / 34) % 2 ? 'sitzt1' : 'sitzt2';
  else if (gross) zustand = mitG ? 'gross-g' : 'gross-steht';
  else if (haltung === 'zieht') zustand = 'zieht';
  else if (haltung === 'ansteht') zustand = t % 190 < 90 && Math.floor(t / 11) % 2 ? 'steht-an' : 'steht';
  else zustand = t % 230 < 55 ? 'streng' : 'steht';
  if (haltung === 'zieht') return { zustand, x: k.x + (Math.floor(t / 7) % 2), y: k.y };
  if (haltung === 'sitzt') return { zustand, x: k.x + (Math.floor(t / 47) % 2), y: k.y - (t % 75 < 12 ? 2 : 0) };
  return { zustand, x: k.x + schritt, y: k.y - hupfer };
}
