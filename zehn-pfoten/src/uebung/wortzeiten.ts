import { klein } from './zeichen';

/** Zeiten eines Wortes in Millisekunden: beim ersten Mal, beim letzten Mal, die beste. */
export interface Wortzeit {
  erst: number;
  jetzt: number;
  best: number;
}
export type Wortzeiten = Record<string, Wortzeit>;

/** Mit Umschalttaste dauert ein Wort länger, deshalb bekommt es dann einen eigenen Eintrag. */
export function schluessel(wort: string, genau: boolean): string {
  return genau ? wort : klein(wort);
}

export function wortzeit(alle: Wortzeiten, wort: string, genau: boolean): Wortzeit | undefined {
  const k = schluessel(wort, genau);
  return Object.hasOwn(alle, k) ? alle[k] : undefined;
}

/** Trägt eine Zeit ein. Liefert true, wenn eine alte Bestzeit gefallen ist. */
export function merkeWort(alle: Wortzeiten, wort: string, genau: boolean, ms: number): boolean {
  const alt = wortzeit(alle, wort, genau);
  if (!alt) {
    alle[schluessel(wort, genau)] = { erst: ms, jetzt: ms, best: ms };
    return false;
  }
  alt.jetzt = ms;
  if (ms >= alt.best) return false;
  alt.best = ms;
  return true;
}

export interface Vergleich {
  wort: string;
  erst: number;
  jetzt: number;
}

/** Die Wörter mit dem größten Fortschritt zuerst. */
export function fortschritte(alle: Wortzeiten, woerter: readonly string[], genau: boolean, anzahl: number): Vergleich[] {
  return [...new Set(woerter)]
    .flatMap((wort) => {
      const z = wortzeit(alle, wort, genau);
      return z ? [{ wort, erst: z.erst, jetzt: z.jetzt }] : [];
    })
    .sort((a, b) => a.jetzt / a.erst - b.jetzt / b.erst)
    .slice(0, anzahl);
}
