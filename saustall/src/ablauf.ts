import { LEVEL } from './leveldaten';
import type { Runde } from './szenen/wege';
import type { Urteil } from './welt/typen';
import type { Welt } from './welt/Welt';

/** Nach dem letzten Tag kommt ab NA GUT jedes Mal der Schluss, allein und miteinander. */
export function kommtAbspann(runde: Runde, tag: number, urteil: Urteil): boolean {
  return runde !== 'duell' && tag === LEVEL.length - 1 && urteil !== 'saustall';
}

/** In den letzten Sekunden wird es hektisch. In der Pause und bei der Kontrolle klingt es wieder wie vorher. */
export function musikFuer(phase: Welt['phase'], angehalten: boolean): 'kinderzimmer' | 'finale' {
  return phase === 'rest' && !angehalten ? 'finale' : 'kinderzimmer';
}

/** Die Seiten der Bestenlisten: zuerst alle Tage zusammen (leere Kennung), dann je zwei Tage. */
export function listenseiten(): string[][] {
  const tage = LEVEL.map((l) => l.id);
  return [[''], ...Array.from({ length: Math.ceil(tage.length / 2) }, (_, i) => tage.slice(2 * i, 2 * i + 2))];
}
