import type { Gegnerart, Leveldaten } from './typen';
import { BREIT, FELD, WERTE } from './werte';

export interface Ort {
  x: number;
  y: number;
}

const { spalten, zeilen } = WERTE.feld;
const GEGNER: Record<string, Gegnerart> = { l: 'lurch', h: 'hupflurch', f: 'flankerl', s: 'einzelsocke', k: 'kluppe', K: 'sockenkoenig' };
const RICHTUNG: Record<string, Ort> = { '.': { x: 0, y: -1 }, '^': { x: 0, y: -1 }, v: { x: 0, y: 1 }, '<': { x: -1, y: -0.6 }, '>': { x: 1, y: -0.6 }, o: { x: 0, y: 0 }, '{': { x: -2.2, y: -0.15 }, '}': { x: 2.2, y: -0.15 }, u: { x: 0, y: -2.2 } };

/**
 * Ein Level aus Zeichen: # fest, = Brett (von unten offen), ~ Wäscheleine (nur Bild), M B Startplätze,
 * l Lurch, h Hupflurch, f Flankerl, s Einzelsocke, k Kluppe, K Sockenkönig, L Leckerli, S Salat (Bonuszimmer).
 * Strömung: . oder ^ hinauf, < > zur Seite, { } schnell zur Seite, u schnell hinauf, v hinunter, o steht.
 */
export class Karte {
  constructor(readonly daten: Leveldaten) {}

  zeichen(spalte: number, zeile: number): string {
    // Über und unter dem Bild gehen Löcher und Mauern gerade weiter, damit man in Ruhe hindurchfällt.
    const z = Math.min(zeilen - 1, Math.max(0, zeile));
    return spalte < 0 || spalte >= spalten ? '#' : this.daten.karte[z][spalte];
  }

  fest(spalte: number, zeile: number): boolean {
    return this.zeichen(spalte, zeile) === '#';
  }

  traegt(spalte: number, zeile: number): boolean {
    const z = this.zeichen(spalte, zeile);
    return z === '#' || z === '=';
  }

  /** Steckt ein Kasten mit Fußpunkt (x, y) in einer Mauer? */
  verbaut(x: number, y: number, halb: number, hoehe: number): boolean {
    for (let z = Math.floor((y - hoehe) / FELD); z <= Math.floor((y - 0.01) / FELD); z++) {
      for (let s = Math.floor((x - halb) / FELD); s <= Math.floor((x + halb - 0.01) / FELD); s++) if (this.fest(s, z)) return true;
    }
    return false;
  }

  /** Wohin eine Blase an dieser Stelle treibt. */
  stroemung(x: number, y: number): Ort {
    const s = Math.min(spalten - 1, Math.max(0, Math.floor(x / FELD)));
    const z = Math.min(zeilen - 1, Math.max(0, Math.floor(y / FELD)));
    return RICHTUNG[this.daten.stroemung[z][s]] ?? RICHTUNG['.'];
  }

  /** Mitte der Unterkante aller Felder mit einem dieser Zeichen. */
  orte(gesucht: string): (Ort & { zeichen: string })[] {
    return this.daten.karte.flatMap((reihe, z) =>
      [...reihe].flatMap((zeichen, s) => (gesucht.includes(zeichen) ? [{ zeichen, x: (s + 0.5) * FELD, y: (z + 1) * FELD }] : [])),
    );
  }

  start(wer: string): Ort {
    const ort = this.orte(wer === 'muffin' ? 'M' : 'B')[0];
    return { x: ort.x, y: ort.y };
  }

  gegner(): (Ort & { art: Gegnerart })[] {
    return this.orte(Object.keys(GEGNER).join('')).map((o) => ({ x: o.x, y: o.y, art: GEGNER[o.zeichen] }));
  }

  leckerli(): Ort[] {
    return this.orte('L');
  }

  /** Links und rechts bleibt eine Mauer stehen. */
  static klemmeX(x: number, rand: number): number {
    return Math.min(BREIT - FELD - rand, Math.max(FELD + rand, x));
  }
}
