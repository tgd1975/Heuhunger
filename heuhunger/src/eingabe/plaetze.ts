import belegung from '../../daten/belegung.json';
import daten from '../../daten/zuzweit.json';
import texte from '../../daten/texte/zuzweit.json';
import type { Seite } from './Beruehrung';
import type { Quelle } from './Quelle';
import { Spielpad } from './Spielpad';
import { Tastatur } from './Tastatur';

const { zuZweit } = belegung;
const PADS = 4;

/** So heißen die Tasten eines Platzes in `belegung.zuZweit.namen`. */
export type Platzart = keyof typeof zuZweit.namen;

/** Ein Sitzplatz am gemeinsamen Gerät: eine Hälfte der Tastatur, ein Gamepad oder eine Seite des Tablets. */
export interface Platz {
  art: Platzart;
  name: string;
  quelle: Quelle;
  /** Nur am Tablet. */
  seite?: Seite;
  /** Nur beim Gamepad: Nummer im Browser. */
  pad?: number;
}

/** Alle Plätze, die sich durch einen Druck von selbst melden. Das Tablet meldet sich über die Seite. */
export const tastenplaetze: Platz[] = [
  { art: 'tastenLinks', name: texte.plaetze.tastenLinks, quelle: new Tastatur(zuZweit.tastenLinks) },
  { art: 'tastenRechts', name: texte.plaetze.tastenRechts, quelle: new Tastatur(zuZweit.tastenRechts) },
  ...Array.from({ length: PADS }, (_, pad): Platz => ({
    art: 'gamepad', name: texte.plaetze.gamepad.replace('{n}', String(pad + 1)), quelle: new Spielpad(pad, zuZweit.gamepad), pad,
  })),
];

export function tabletplatz(seite: Seite, haelften: Record<Seite, Quelle>): Platz {
  return { art: 'touch', name: seite === 'links' ? texte.plaetze.touchLinks : texte.plaetze.touchRechts, quelle: haelften[seite], seite };
}

/** Am Handy verdecken zwei Knopffelder das halbe Bild. */
export function istTabletGross(): boolean {
  return Math.min(window.screen.width, window.screen.height) >= daten.tabletAb;
}
