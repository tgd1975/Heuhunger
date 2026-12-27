import stufen from '../daten/stufen.json';
import { Runde } from '../src/regeln/Runde';
import { Satz } from '../src/regeln/Satz';
import type { Tastenstand } from '../src/regeln/statistik';
import type { Ereignis, Gast, Stufe, Taste } from '../src/regeln/typen';

export const SCHRITT = 1000 / 60;

/** Kleiner, wiederholbarer Zufall. */
export function wuerfel(saat: number): () => number {
  let z = saat * 7919;
  return () => {
    z = (z * 1664525 + 1013904223) >>> 0;
    return z / 2 ** 32;
  };
}

export function stufe(id: string): Stufe {
  return stufen.find((s) => s.id === id) as Stufe;
}

export const LINKS = new Satz('links');
/** Alle Tastensätze, mit und ohne Leertaste, je mit einem Namen für die Tests. */
export const ALLE_SAETZE: [string, Satz][] = [
  ['links', LINKS],
  ['links mit Leertaste', new Satz('links', true)],
  ['pfeile', new Satz('pfeile')],
  ['pfeile mit Leertaste', new Satz('pfeile', true)],
  ['rechts', new Satz('rechts')],
];

export function neueRunde(id: string, saat = 1, satz = LINKS, vorwissen?: Tastenstand): Runde {
  return new Runde(stufe(id), satz, wuerfel(saat), vorwissen);
}

export interface Kind {
  /** So lange braucht es, bis es drückt */
  reaktionMs: (gast: Gast) => number;
  /** Fällt es auf den Roboter herein? */
  fuettertRoboter?: boolean;
  /** Drückt statt der richtigen Taste eine andere */
  verwechselt?: (gast: Gast) => Taste | undefined;
  haelt?: boolean;
}

/** Spielt eine ganze Runde über dieselben Eingaben wie ein Mensch und sammelt alle Ereignisse. */
export function spiele(id: string, kind: Kind, saat = 1, satz = LINKS): { runde: Runde; ereignisse: Ereignis[] } {
  const runde = neueRunde(id, saat, satz);
  const ereignisse: Ereignis[] = [];
  const erledigt = new Set<number>();
  const gehalten = new Set<Taste>();
  while (!runde.vorbei) {
    runde.schritt(SCHRITT);
    for (const g of runde.gaeste) {
      if (erledigt.has(g.nr) || g.alter < kind.reaktionMs(g)) continue;
      erledigt.add(g.nr);
      if (g.wer === 'roboter' && !kind.fuettertRoboter) continue;
      const taste = kind.verwechselt?.(g) ?? g.taste;
      runde.druecke(taste);
      if (g.phase === 'haelt' && kind.haelt !== false) gehalten.add(taste);
      else runde.lasse(taste);
    }
    for (const t of gehalten) if (!runde.gaeste.some((g) => g.taste === t && g.phase === 'haelt')) gehalten.delete(t);
    ereignisse.push(...runde.nimmEreignisse());
  }
  return { runde, ereignisse };
}

export function zaehle(ereignisse: Ereignis[], art: Ereignis['art']): number {
  return ereignisse.filter((e) => e.art === art).length;
}

/** Eine Taste, an der gerade niemand ist. */
export function leereTaste(runde: Runde): Taste {
  return runde.satz.tasten.find((t) => !runde.gaeste.some((g) => g.taste === t))!;
}

/** Lässt die Zeit laufen, bis die Bedingung stimmt. */
export function bis(runde: Runde, stimmt: () => boolean): void {
  while (!stimmt()) {
    if (runde.vorbei) throw new Error('Das kam in der ganzen Runde nicht vor');
    runde.schritt(SCHRITT);
  }
}
