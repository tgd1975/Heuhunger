import type { Moebelart } from '../typen';
import { WERTE } from '../werte';
import { Stoerer } from './Stoerer';

const { besetzt: B, zimmer } = WERTE;

/** Die Oma ist dran: Das Kind setzt sich mit dem Telefon auf ein Möbel, und so lange geht dort nichts hinein. */
export class Sperre extends Stoerer {
  readonly art = 'zu';

  constructor(
    x: number,
    readonly moebel: Moebelart,
  ) {
    super(x, zimmer.boden);
  }

  /** Ab jetzt ist zu. Vorher klingelt es nur. */
  get unterwegs(): boolean {
    return this.zeit > B.vorwarnung;
  }

  get weg(): boolean {
    return this.zeit > B.vorwarnung + B.dauer;
  }

  /** Umrennen tut es niemanden. */
  trifft(): boolean {
    return false;
  }
}
