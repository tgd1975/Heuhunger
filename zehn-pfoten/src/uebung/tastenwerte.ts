import werte from '../../daten/werte.json';
import { istGross, klein } from './zeichen';
import { ziehe, type Zufall } from './zufall';

const W = werte.tasten;
export const UMSCHALT = 'umschalt';

/** Was über eine Taste bekannt ist: Versuche, gleitende Fehlerquote, gleitende Zeit bis zum Treffer. */
export interface Tastenwert {
  n: number;
  fehler: number;
  ms: number;
}
export type Tastenwerte = Record<string, Tastenwert>;
export type Stufe = 'frei' | 'kennt' | 'gut';

/** Trägt einen Treffer ein. `fehler` heißt: vorher war mindestens eine falsche Taste dabei. */
export function merke(alle: Tastenwerte, taste: string, ms: number, fehler: boolean): void {
  const t = Math.min(W.pauseMs, Math.max(0, ms));
  const alt = Object.hasOwn(alle, taste) ? alle[taste] : undefined;
  if (!alt) {
    alle[taste] = { n: 1, fehler: fehler ? 1 : 0, ms: t };
    return;
  }
  const g = W.gleitend;
  alt.n += 1;
  alt.fehler += ((fehler ? 1 : 0) - alt.fehler) * g;
  alt.ms += (t - alt.ms) * g;
}

/** Trägt ein getipptes Zeichen ein. Bei Großbuchstaben zählt die Umschalttaste mit, wenn `genau` gilt. */
export function merkeZeichen(alle: Tastenwerte, z: string, ms: number, fehler: boolean, genau: boolean): void {
  if (z === ' ') return;
  merke(alle, klein(z), ms, fehler);
  if (genau && istGross(z)) merke(alle, UMSCHALT, ms, fehler);
}

/** Je höher, desto öfter soll die Taste vorkommen: oft daneben, langsam oder noch kaum geübt. */
export function gewicht(w: Tastenwert | undefined): number {
  const g = W.gewicht;
  if (!w) return g.grund + g.unbekannt;
  const langsam = Math.min(g.hoechstensLangsam, (Math.max(0, w.ms - g.langsamAbMs) / 1000) * g.jeSekunde);
  return g.grund + w.fehler * g.fehler + langsam + (w.n < W.kennt.versuche ? g.unbekannt : 0);
}

/** Zieht die nächste Taste, schwache öfter. Dieselbe kommt nicht zweimal hintereinander. */
export function waehleTaste(tasten: readonly string[], alle: Tastenwerte, zufall: Zufall, zuletzt?: string): string {
  const andere = tasten.filter((t) => t !== zuletzt);
  return ziehe(andere.length ? andere : tasten, (t) => gewicht(alle[t]), zufall);
}

/** Mittleres Gewicht der Tasten eines Wortes. */
export function wortgewicht(wort: string, alle: Tastenwerte): number {
  const zeichen = [...klein(wort)].filter((z) => z !== ' ');
  return zeichen.reduce((s, z) => s + gewicht(alle[z]), 0) / Math.max(1, zeichen.length);
}

export function stufe(w: Tastenwert | undefined): Stufe {
  const reicht = (g: typeof W.gut): boolean => !!w && w.n >= g.versuche && w.fehler <= g.fehler && w.ms <= g.ms;
  return reicht(W.gut) ? 'gut' : reicht(W.kennt) ? 'kennt' : 'frei';
}
