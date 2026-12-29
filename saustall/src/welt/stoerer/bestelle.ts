import type { Moebelart, Stoerplan } from '../typen';
import { WERTE } from '../werte';
import { Polster } from './Polster';
import { Sauger } from './Sauger';
import { Sperre } from './Sperre';
import type { Stoerer } from './Stoerer';

const { breite } = WERTE.zimmer;

/** Der Teil des Zimmers, in dem er auftritt. `von` bis `bis` ist der Bereich, in dem man stehen kann. */
export interface Revier {
  von: number;
  bis: number;
  /** Die gespiegelte Hälfte gegeneinander */
  rechts: boolean;
  halb: boolean;
  /** Wo auf dieser Seite die Mitte eines Möbels ist */
  mitte: (moebel: Moebelart) => number;
}

/** Macht aus einem Eintrag im Plan den Störenfried. Rechts ist alles gespiegelt, wie beim Regen. */
export function bestelle(p: Stoerplan, { von, bis, rechts, halb, mitte }: Revier): Stoerer {
  switch (p.art) {
    case 'sauger': {
      const [links, ganzRechts] = [-WERTE.sauger.draussen, breite + WERTE.sauger.draussen];
      // Gegeneinander kommt er von der Außenwand und verschwindet am Klebeband.
      if (halb) return new Sauger(rechts ? ganzRechts : links, breite / 2);
      return p.von === 'links' ? new Sauger(links, ganzRechts) : new Sauger(ganzRechts, links);
    }
    case 'polster':
      return new Polster(rechts ? bis - p.ort * (bis - von) : von + p.ort * (bis - von));
    case 'zu':
      return new Sperre(mitte(p.moebel), p.moebel);
  }
}
