import type { Korbding } from './typen';
import { DINGE, WERTE } from './werte';

const { bleibt, zappelt } = WERTE.einzelsocke;

/** Was in den Korb kommt. Bei der Einzelsocke läuft ab da die Uhr, jedes Mal von vorn. */
export const insKorb = (was: string, doppelt: boolean): Korbding => ({ was, doppelt, ...(DINGE[was].lebt && { uhr: bleibt }) });

export const zappeltSchon = (k: Korbding): boolean => k.uhr !== undefined && k.uhr <= zappelt;

/**
 * Ein Schritt im Korb. Liefert, ob eine gerade zu zappeln beginnt, und die Stellen, aus denen jetzt eine hupft,
 * die oberste zuerst: So kann man sie der Reihe nach herausnehmen.
 */
export function ticke(korb: Korbding[]): { beginnt: boolean; hupfen: number[] } {
  let beginnt = false;
  const hupfen: number[] = [];
  for (let i = korb.length - 1; i >= 0; i--) {
    const k = korb[i];
    if (k.uhr === undefined) continue;
    k.uhr--;
    if (k.uhr === zappelt) beginnt = true;
    if (k.uhr <= 0) hupfen.push(i);
  }
  return { beginnt, hupfen };
}
