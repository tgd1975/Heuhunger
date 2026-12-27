import belegung from '../../daten/belegung.json';
import type { Quelle, Taste } from './Quelle';

export type Tastenbelegung = Record<string, string[]>;
const ZEICHENTASTE = /^(Key|Digit|Space)/;

export class Tastatur implements Quelle {
  readonly geraet = 'tastatur';
  readonly gehalten = new Set<Taste>();
  /** Beim Tippen eines Namens steuern Buchstaben nichts. */
  tippen = false;
  private readonly unten = new Set<string>();
  private frisch: Taste[] = [];

  /** Zu zweit hat jede Seite der Tastatur ihre eigene Belegung. */
  constructor(private readonly belegt: Tastenbelegung = belegung.tastatur) {
    window.addEventListener('keydown', (e) => this.druecke(e));
    window.addEventListener('keyup', (e) => {
      this.unten.delete(e.code);
      this.rechneNeu();
    });
    window.addEventListener('blur', () => {
      this.unten.clear();
      this.rechneNeu();
    });
  }

  aktualisiere(): void {
    // Die Ereignisse kommen von selbst.
  }

  nimmFrische(): Taste[] {
    const liste = this.frisch;
    this.frisch = [];
    return liste;
  }

  private druecke(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (this.tippen && ZEICHENTASTE.test(e.code)) return;
    const tasten = this.belegt[e.code] as Taste[] | undefined;
    if (!tasten) return;
    e.preventDefault();
    if (e.repeat || this.unten.has(e.code)) return;
    this.unten.add(e.code);
    this.frisch.push(...tasten);
    this.rechneNeu();
  }

  private rechneNeu(): void {
    this.gehalten.clear();
    for (const code of this.unten) for (const t of this.belegt[code]) this.gehalten.add(t as Taste);
  }
}
