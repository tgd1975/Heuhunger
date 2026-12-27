import regeln from '../../daten/regeln.json';
import { TASTEN, type Stufe, type Taste, type Zufall } from './typen';

/** Welche Tasten gerade beschriftet sind. In Stufe 2 verschwindet nach und nach ein Buchstabe nach dem anderen. */
export class Buchstaben {
  private readonly wegAb = new Map<Taste, number>();
  private readonly zurueckBis = new Map<Taste, number>();

  constructor(stufe: Stufe, zufall: Zufall) {
    if (stufe.buchstaben === 'immer') return;
    const rest: Taste[] = [...TASTEN];
    for (let i = 0; rest.length; i++) {
      const [t] = rest.splice(Math.floor(zufall() * rest.length), 1);
      this.wegAb.set(t, (stufe.verschwindenAbMs ?? 0) + i * (stufe.verschwindenAlleMs ?? 0));
    }
  }

  /** Hilft kurz auf die Sprünge. */
  zeige(t: Taste, zeit: number): void {
    this.zurueckBis.set(t, zeit + regeln.buchstabeZurueckMs);
  }

  sichtbar(t: Taste, zeit: number): boolean {
    return zeit < (this.wegAb.get(t) ?? Infinity) || zeit < (this.zurueckBis.get(t) ?? 0);
  }
}
