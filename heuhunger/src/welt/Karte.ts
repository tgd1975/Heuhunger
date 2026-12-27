import { KACHEL } from './geometrie';
import type { Rechteck } from './typen';

export interface Fund {
  zeichen: string;
  spalte: number;
  zeile: number;
}

const BODEN = new Set(['#', 'n', '=', 'f', 'w']);

/**
 * Die feste Umgebung aus der Zeichenkarte.
 * `#` fest, `n` nur obere Hälfte fest, `=` Brett (von unten durchlässig),
 * `f` hohler Boden, `w` Wasser. Alles andere sind Dinge, siehe `funde`.
 */
export class Karte {
  readonly breite: number;
  readonly hoehe: number;
  readonly funde: Fund[] = [];
  private readonly felder: string[][];
  /** Eingebrochene hohle Böden: Schlüssel -> Sekunden bis zur Rückkehr. */
  readonly eingebrochen = new Map<string, number>();

  constructor(zeilen: string[]) {
    this.hoehe = zeilen.length;
    this.breite = Math.max(...zeilen.map((z) => z.length));
    this.felder = zeilen.map((zeile, y) =>
      [...zeile.padEnd(this.breite, '.')].map((c, x) => {
        if (BODEN.has(c)) return c;
        if (c !== '.' && c !== ' ') this.funde.push({ zeichen: c, spalte: x, zeile: y });
        return '.';
      }),
    );
  }

  feld(spalte: number, zeile: number): string {
    if (spalte < 0 || spalte >= this.breite) return '#';
    if (zeile < 0) return this.felder[0][spalte] === '#' ? '#' : '.';
    if (zeile >= this.hoehe) return '#';
    return this.felder[zeile][spalte];
  }

  /** Rundum feste Flächen, die den Bereich berühren. */
  feste(bereich: Rechteck): Rechteck[] {
    const liste: Rechteck[] = [];
    this.jedes(bereich, (c, x, y) => {
      if (c === '#') liste.push({ x: x * KACHEL, y: y * KACHEL, b: KACHEL, h: KACHEL });
      if (c === 'n') liste.push({ x: x * KACHEL, y: y * KACHEL, b: KACHEL, h: KACHEL / 2 });
      if (c === 'f' && !this.eingebrochen.has(`${x},${y}`)) {
        liste.push({ x: x * KACHEL, y: y * KACHEL, b: KACHEL, h: KACHEL });
      }
    });
    return liste;
  }

  /** Bretter: nur von oben fest. */
  bretter(bereich: Rechteck): Rechteck[] {
    const liste: Rechteck[] = [];
    this.jedes(bereich, (c, x, y) => {
      if (c === '=') liste.push({ x: x * KACHEL, y: y * KACHEL, b: KACHEL, h: 4 });
    });
    return liste;
  }

  hohle(bereich: Rechteck): { spalte: number; zeile: number }[] {
    const liste: { spalte: number; zeile: number }[] = [];
    this.jedes(bereich, (c, spalte, zeile) => {
      if (c === 'f' && !this.eingebrochen.has(`${spalte},${zeile}`)) liste.push({ spalte, zeile });
    });
    return liste;
  }

  /** Oberkante des Wassers an dieser Stelle, falls dort welches ist. */
  wasser(bereich: Rechteck): number | undefined {
    let kante: number | undefined;
    this.jedes(bereich, (c, x, y) => {
      if (c !== 'w') return;
      while (this.feld(x, y - 1) === 'w') y--;
      kante = Math.min(kante ?? Infinity, y * KACHEL + 4);
    });
    return kante;
  }

  /** Böden kommen wieder, aber nicht, solange `besetzt` jemanden dort oder darunter meldet. */
  altere(dt: number, besetzt: (spalte: number, zeile: number) => boolean): void {
    for (const [ort, rest] of this.eingebrochen) {
      const [spalte, zeile] = ort.split(',').map(Number);
      if (rest <= dt && besetzt(spalte, zeile)) continue;
      if (rest <= dt) this.eingebrochen.delete(ort);
      else this.eingebrochen.set(ort, rest - dt);
    }
  }

  enthaelt(zeichen: string): boolean {
    return this.felder.some((zeile) => zeile.includes(zeichen));
  }

  private jedes(r: Rechteck, f: (c: string, spalte: number, zeile: number) => void): void {
    const x2 = Math.floor((r.x + r.b - 0.001) / KACHEL);
    const y2 = Math.floor((r.y + r.h - 0.001) / KACHEL);
    for (let y = Math.floor(r.y / KACHEL); y <= y2; y++) {
      for (let x = Math.floor(r.x / KACHEL); x <= x2; x++) f(this.feld(x, y), x, y);
    }
  }
}
