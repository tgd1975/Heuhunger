import belegung from '../../daten/belegung.json';
import type { Quelle, Taste } from './Quelle';

const TASTEN = belegung.tastatur as Record<string, Taste[]>;
const ZEICHENTASTE = /^(Key|Digit|Space)/;

export class Tastatur implements Quelle {
  readonly geraet = 'tastatur';
  readonly gehalten = new Set<Taste>();
  /** Beim Tippen eines Namens steuern Buchstaben nichts. */
  tippen = false;
  private readonly unten = new Set<string>();
  private frisch: Taste[] = [];

  constructor() {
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
    const tasten = TASTEN[e.code];
    if (!tasten) return;
    e.preventDefault();
    if (e.repeat || this.unten.has(e.code)) return;
    this.unten.add(e.code);
    this.frisch.push(...tasten);
    this.rechneNeu();
  }

  private rechneNeu(): void {
    this.gehalten.clear();
    for (const code of this.unten) for (const t of TASTEN[code]) this.gehalten.add(t);
  }
}
