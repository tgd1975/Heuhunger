import { zufallAus, zwischen } from '../../../gemeinsam/zufall';
import type { Leveldaten } from './typen';
import { DINGE, WERTE } from './werte';

/** Ein Ding, das irgendwann vom Bett fällt. */
export interface Tropfen {
  was: string;
  /** Schritt, in dem es an der Kante zu wackeln beginnt */
  ab: number;
  /** Ort zwischen 0 (linker Rand des Bereichs) und 1 (rechter Rand) */
  ort: number;
  /** Wohin es segelt */
  seite: 1 | -1;
}

const { bahnen, hoechstWeg, erstes, streuung } = WERTE.regen;

/**
 * Was wann wo fällt. Hängt nur vom Level ab, nie davon, wie jemand spielt. `breite` ist der Bereich in Pixeln.
 * `mehr` ist der Faktor, um den in derselben Zeit mehr fällt.
 */
export function plane(level: Leveldaten, breite: number, mehr = 1): Tropfen[] {
  const zufall = zufallAus(level.saat);
  const namen = Object.keys(level.dinge);
  const waehle = (auswahl: string[]): string => {
    let rest = zufall() * auswahl.reduce((s, n) => s + level.dinge[n], 0);
    return auswahl.find((n) => (rest -= level.dinge[n]) < 0) ?? auswahl[auswahl.length - 1];
  };
  const weit = Math.max(2, Math.round((hoechstWeg / breite) * bahnen));
  const liste: Tropfen[] = [];
  const anzahl = Math.round(level.anzahl * mehr);
  const [anfang, ende] = level.abstand.map((a) => a / mehr);
  let ab = erstes;
  let bahn = Math.floor(bahnen / 2);
  let vorher = '';
  for (let i = 0; i < anzahl; i++) {
    const sorte = vorher && DINGE[vorher].sorte;
    const nochEins = !!sorte && sorte !== 'leckerli' && zufall() < level.gleiches;
    const was = waehle(namen.filter((n) => (nochEins ? DINGE[n].sorte === sorte : !vorher || n !== vorher)));
    // Nie zweimal auf dieselbe Stelle, und nie weiter weg, als man laufen kann.
    const moeglich = Array.from({ length: bahnen }, (_, b) => b).filter((b) => b !== bahn && Math.abs(b - bahn) <= weit);
    bahn = moeglich[Math.floor(zufall() * moeglich.length)];
    liste.push({ was, ab: Math.round(ab), ort: bahn / (bahnen - 1), seite: zufall() < 0.5 ? 1 : -1 });
    const fortschritt = i / Math.max(1, anzahl - 1);
    ab += anfang + (ende - anfang) * fortschritt + zwischen(zufall, streuung as [number, number]);
    vorher = was;
  }
  return liste;
}
