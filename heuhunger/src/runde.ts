import type { Platz } from './eingabe/plaetze';
import { Steuerung } from './eingabe/Steuerung';
import type { Paareingabe, Wer } from './welt/typen';

const BEIDE: Wer[] = ['muffin', 'brownie'];

/** Zwei Personen an einem Gerät: wer wo sitzt, was sie gerade drücken und wie im Garten gezählt wird. */
export class Runde {
  /** Im Garten zählt jede Figur für sich. */
  wettfressen = false;
  private readonly steuerungen: Record<Wer, Steuerung>;

  constructor(readonly plaetze: Record<Wer, Platz>) {
    this.steuerungen = { muffin: new Steuerung([plaetze.muffin.quelle]), brownie: new Steuerung([plaetze.brownie.quelle]) };
  }

  /** Einmal pro Bild, vor `schritt`. */
  lies(): void {
    for (const wer of BEIDE) this.steuerungen[wer].lies();
  }

  /** Eingaben beider Personen für genau einen Simulationsschritt. */
  schritt(): Paareingabe {
    return { muffin: this.steuerungen.muffin.schritt(), brownie: this.steuerungen.brownie.schritt() };
  }

  nimmIrgendeine(): boolean {
    return BEIDE.map((wer) => this.steuerungen[wer].nimmIrgendeine()).some(Boolean);
  }

  leere(): void {
    for (const wer of BEIDE) this.steuerungen[wer].leere();
  }

  /** Wer am Tablet auf welcher Seite spielt. */
  get amTablet(): { links?: Wer; rechts?: Wer } {
    return Object.fromEntries(BEIDE.filter((wer) => this.plaetze[wer].seite).map((wer) => [this.plaetze[wer].seite, wer]));
  }

  get braucht(): number[] {
    return BEIDE.map((wer) => this.plaetze[wer].pad).filter((n) => n !== undefined);
  }
}

let runde: Runde | undefined;

/** Die laufende Runde zu zweit, oder nichts, wenn eine Person allein spielt. */
export const aktuelleRunde = (): Runde | undefined => runde;

export function beginneRunde(plaetze: Record<Wer, Platz>): Runde {
  runde = new Runde(plaetze);
  return runde;
}

export function beendeRunde(): void {
  runde = undefined;
}
