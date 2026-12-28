import { Steuerung as Grundlage } from '../../../gemeinsam/eingabe/Steuerung';
import type { Eingabe } from '../welt/typen';

export class Steuerung extends Grundlage {
  /**
   * Eingabe für genau einen Simulationsschritt. Nur der erste nach einem Druck bekommt ihn als neu.
   * Gibt es in einem Bild keinen Schritt, bleibt der Druck liegen und geht nicht verloren.
   */
  schritt(): Eingabe {
    const e: Eingabe = {
      links: this.da('links'),
      rechts: this.da('rechts'),
      runter: this.da('runter'),
      sprung: this.da('sprung'),
      niesen: this.da('niesen'),
      neu: { sprung: this.neu('sprung'), niesen: this.neu('niesen') },
    };
    for (const t of ['links', 'rechts', 'runter', 'hoch', 'sprung', 'niesen']) this.nimm(t);
    return e;
  }
}
