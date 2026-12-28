import { Beruehrung } from '../../../gemeinsam/eingabe/Beruehrung';
import type { Wer } from '../../../gemeinsam/figuren/wer';
import knoepfe from '../../daten/knoepfe.json';

/** Knöpfe am Bildschirm. Ducken kann nur Muffin. */
export class Knopffeld extends Beruehrung {
  constructor() {
    super(knoepfe);
  }

  /** Was zu sehen ist: Wer allein spielt, wer links und rechts sitzt, oder nichts. */
  zeige(wer: Wer[]): void {
    this.zeigeFuer(wer.length);
    wer.forEach((w, i) => this.blendeAus('ducken', i, w !== 'muffin'));
  }
}
