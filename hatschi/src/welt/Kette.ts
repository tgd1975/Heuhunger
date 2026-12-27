import type { Wer } from './typen';
import { WERTE } from './werte';

/** Alles, was ein einziger Stups zum Platzen bringt. */
export class Kette {
  glieder = 0;
  gegner = 0;
  punkte = 0;
  doppelt = false;
  /** Wo zuletzt etwas geplatzt ist */
  x = 0;
  y = 0;
  /** Wann zuletzt ein Lurch frei wurde */
  zuletzt = -Infinity;

  constructor(readonly wer: Wer) {}

  /** Punkte für den nächsten Lurch dieser Kette: einfach, zweifach, vierfach, achtfach. */
  zaehleGegner(): number {
    const { grundpunkte, faktoren } = WERTE.kette;
    const punkte = grundpunkte * faktoren[Math.min(this.gegner, faktoren.length - 1)] * (this.doppelt ? WERTE.zuZweit.doppelFaktor : 1);
    this.gegner++;
    this.punkte += punkte;
    return punkte;
  }
}
