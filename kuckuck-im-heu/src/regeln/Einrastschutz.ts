import regeln from '../../daten/regeln.json';
import type { Satz } from './Satz';
import type { Taste } from './typen';

/**
 * Fünfmal Umschalten ohne eine andere Taste dazwischen, und Windows fragt nach der Einrastfunktion.
 * Deshalb kommt so eine Taste erst wieder dran, wenn inzwischen wirklich eine andere gedrückt wurde,
 * und auch dann nur ein paarmal knapp hintereinander.
 */
export class Einrastschutz {
  private offen = false;
  private verlauf: Taste[] = [];

  constructor(private readonly satz: Satz) {}

  eingeladen(t: Taste): void {
    this.verlauf = [...this.verlauf, t].slice(-regeln.einrasten.fenster);
    if (this.heikel(t)) this.offen = true;
  }

  gedrueckt(t: Taste): void {
    this.offen = this.heikel(t);
  }

  erlaubt(t: Taste): boolean {
    return !this.heikel(t) || (!this.offen && this.verlauf.filter((x) => x === t).length < regeln.einrasten.hoechstens);
  }

  private heikel(t: Taste): boolean {
    return this.satz.angaben[t].einrasten === true;
  }
}
