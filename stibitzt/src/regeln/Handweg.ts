import { abstand } from './rechnen';
import type { Ort } from './typen';

/** Misst, wie gerade die Hand von einem Ort zum anderen fährt. */
export class Handweg {
  private laenge = 0;

  constructor(private readonly von: Ort) {}

  weiter(von: Ort, nach: Ort): void {
    this.laenge += abstand(von, nach);
  }

  /** Luftlinie durch gefahrenen Weg, 1 ist schnurgerade. */
  ruhe(ziel: Ort): number {
    return this.laenge ? Math.min(1, abstand(this.von, ziel) / this.laenge) : 1;
  }
}
