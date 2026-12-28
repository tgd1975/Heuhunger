import werte from '../../daten/werte.json';
import { lektionen } from './lektionen';
import type { Tastenwerte } from './tastenwerte';
import type { Wortzeiten } from './wortzeiten';

export const TEILE = ['finden', 'woerter', 'regen', 'brief'] as const;
export type Teil = (typeof TEILE)[number];

/** Alles, was gespeichert wird. Felder nicht umbenennen, sonst ist der Fortschritt weg. */
export interface Stand {
  vorspann: boolean;
  finger: boolean;
  /** Je Lektion die Teile, die schon einmal gemacht wurden. */
  teile: Record<string, string[]>;
  tasten: Tastenwerte;
  woerter: Wortzeiten;
  /** Beste Punkte im Salatregen je Lektion. Das alte Feld „regen“ galt für 16 Blätter mit längeren Wörtern. */
  regenbest: Record<string, number>;
  /** Beste Punkte im Salatsturm. */
  sturm: number;
  /** Tempo des Salatregens vom letzten Mal, 0 = noch keines. */
  fallzeit: number;
  /** So weit ist der ganze Brief schon getippt. */
  briefstelle: number;
  geliefert: boolean;
}

export function neuerStand(): Stand {
  return { vorspann: false, finger: true, teile: {}, tasten: {}, woerter: {}, regenbest: {}, sturm: 0, fallzeit: 0, briefstelle: 0, geliefert: false };
}

/** Wirft weg, was in einem gespeicherten Stand nicht brauchbar ist. */
export function bereinige(s: Stand): Stand {
  const zahl = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x) && x >= 0;
  const nur = <T>(alle: Record<string, T>, ok: (t: T) => boolean): Record<string, T> =>
    Object.fromEntries(Object.entries(alle).filter(([, t]) => t !== null && t !== undefined && ok(t)));
  return {
    ...s,
    teile: nur(s.teile, (t) => Array.isArray(t)),
    tasten: nur(s.tasten, (t) => zahl(t.n) && zahl(t.fehler) && zahl(t.ms)),
    woerter: nur(s.woerter, (w) => zahl(w.erst) && zahl(w.jetzt) && zahl(w.best)),
    regenbest: nur(s.regenbest, zahl),
    sturm: zahl(s.sturm) ? s.sturm : 0,
    fallzeit: zahl(s.fallzeit) ? s.fallzeit : 0,
    briefstelle: zahl(s.briefstelle) ? Math.floor(s.briefstelle) : 0,
  };
}

export function hatTeil(s: Stand, nr: number, teil: Teil): boolean {
  return s.teile[nr]?.includes(teil) ?? false;
}

export function istGeschafft(s: Stand, nr: number): boolean {
  return TEILE.every((t) => hatTeil(s, nr, t));
}

/** Der Reihe nach frei. Was einmal geschafft ist, bleibt frei. */
export function istFrei(s: Stand, nr: number): boolean {
  return nr === 1 || istGeschafft(s, nr) || istGeschafft(s, nr - 1);
}

/** Trägt einen Teil ein. Liefert true, wenn die Lektion damit zum ersten Mal geschafft ist. */
export function schliesseAb(s: Stand, nr: number, teil: Teil): boolean {
  if (hatTeil(s, nr, teil)) return false;
  (s.teile[nr] ??= []).push(teil);
  return istGeschafft(s, nr);
}

export function offenerTeil(s: Stand, nr: number): Teil | undefined {
  return TEILE.find((t) => !hatTeil(s, nr, t));
}

/** So viele Lektionen sind ohne Lücke geschafft. */
export function geschafftBis(s: Stand): number {
  const erste = lektionen.find((l) => !istGeschafft(s, l.nr));
  return erste ? erste.nr - 1 : lektionen.length;
}

/** Die Lektion, mit der es weitergeht. */
export function naechsteLektion(s: Stand): number {
  return Math.min(lektionen.length, geschafftBis(s) + 1);
}

export function schnellFrei(s: Stand): boolean {
  return geschafftBis(s) >= werte.schnell.abLektion;
}

export function sturmFrei(s: Stand): boolean {
  return geschafftBis(s) >= werte.sturm.abLektion;
}

export function allesGeschafft(s: Stand): boolean {
  return geschafftBis(s) === lektionen.length;
}

/** Wer den Brief schon einmal abgeschickt hat, darf ihn immer tippen, auch wenn Lektionen dazukommen. */
export function briefFrei(s: Stand): boolean {
  return s.geliefert || allesGeschafft(s);
}
