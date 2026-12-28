import griffe from '../../daten/griffe.json';
import regeln from '../../daten/regeln.json';
import type { Griffart, Zufall } from './typen';

const C = regeln.coup;
const ALLE = griffe as Griffart[];

/**
 * Der Takt im großen Coup: welche Spielart dran ist und wann die nächste kommt. Gezogen wird aus einem
 * gemischten Stapel mit allen, erst wenn er leer ist, kommt ein neuer.
 */
export class Coup {
  spielart: Griffart;
  private stapel: Griffart[] = [];
  private stuecke = 0;
  private ms = 0;

  constructor(private readonly zufall: Zufall) {
    this.spielart = this.ziehe();
  }

  /** Von dieser Spielart ist genug geholt */
  get genug(): boolean {
    return this.stuecke >= ((C.stueckeBei as Partial<Record<Griffart, number>>)[this.spielart] ?? C.stuecke);
  }

  /** Genug geholt, oder die Zeit für diese Spielart ist um */
  get faellig(): boolean {
    return this.genug || this.ms >= C.hoechstensMs;
  }

  zaehleStueck(): void {
    this.stuecke++;
  }

  vergeht(ms: number): void {
    this.ms += ms;
  }

  /** Die nächste Spielart ist dran. */
  weiter(): Griffart {
    this.stuecke = this.ms = 0;
    return (this.spielart = this.ziehe());
  }

  private ziehe(): Griffart {
    if (!this.stapel.length) this.stapel = this.mische(this.spielart);
    return this.stapel.shift()!;
  }

  /** Alle einmal, und vorne nie die, die gerade erst dran war. */
  private mische(eben?: Griffart): Griffart[] {
    const stapel = [...ALLE];
    for (let i = stapel.length - 1; i > 0; i--) {
      const j = Math.floor(this.zufall() * (i + 1));
      [stapel[i], stapel[j]] = [stapel[j], stapel[i]];
    }
    if (stapel[0] === eben) stapel.push(stapel.shift()!);
    return stapel;
  }
}
