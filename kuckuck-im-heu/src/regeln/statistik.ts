import type { Taste } from './typen';

/** Was auf einer Taste bisher geschah. */
export interface Tastenwert {
  treffer: number;
  fehler: number;
  /** Summe der Reaktionszeiten aller Treffer */
  ms: number;
}
export type Tastenstand = Record<Taste, Tastenwert>;

export function leererStand(tasten: Taste[]): Tastenstand {
  return Object.fromEntries(tasten.map((t) => [t, { treffer: 0, fehler: 0, ms: 0 }]));
}

/** Zählt zwei Stände derselben Tasten zusammen, der erste zählt nur mit dem angegebenen Anteil. */
export function vereine(alt: Tastenstand, neu: Tastenstand, anteil = 1): Tastenstand {
  const tasten = Object.keys(neu);
  const summe = leererStand(tasten);
  for (const t of tasten) {
    for (const feld of ['treffer', 'fehler', 'ms'] as const) summe[t][feld] = alt[t][feld] * anteil + neu[t][feld];
  }
  return summe;
}

/** Liest einen gespeicherten Stand. Alles, was keine brauchbare Zahl ist, zählt als null. */
export function liesStand(roh: unknown, tasten: Taste[]): Tastenstand {
  const stand = leererStand(tasten);
  const quelle = (roh ?? {}) as Partial<Record<Taste, Partial<Tastenwert>>>;
  for (const t of tasten) {
    for (const feld of ['treffer', 'fehler', 'ms'] as const) {
      const wert = quelle[t]?.[feld];
      if (typeof wert === 'number' && Number.isFinite(wert) && wert >= 0) stand[t][feld] = wert;
    }
  }
  return stand;
}

export function mittlereZeit(werte: Tastenwert[]): number | undefined {
  const treffer = werte.reduce((s, w) => s + w.treffer, 0);
  return treffer > 0 ? werte.reduce((s, w) => s + w.ms, 0) / treffer : undefined;
}
