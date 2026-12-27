import { Quelle, type Taste } from './Quelle';

export type Tastenbelegung = Record<string, string[]>;

/** Die Tastatur oder eine Hälfte davon. Tasten nach ihrem Platz, nicht nach der Beschriftung. */
export class Tastatur extends Quelle {
  /** Beim Schreiben eines Namens steuern Zeichentasten nichts. */
  static tippen = false;
  private readonly unten = new Set<string>();

  constructor(private readonly belegt: Tastenbelegung) {
    super('tastatur');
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

  private druecke(e: KeyboardEvent): void {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (Tastatur.tippen && e.key.length === 1) return;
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
