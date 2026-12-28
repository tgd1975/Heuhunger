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
const ALLE_BAHNEN = Array.from({ length: bahnen }, (_, b) => b);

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
    const moeglich = ALLE_BAHNEN.filter((b) => b !== bahn && Math.abs(b - bahn) <= weit);
    bahn = moeglich[Math.floor(zufall() * moeglich.length)];
    const wirf = (ding: string, b: number): void => void liste.push({ was: ding, ab: Math.round(ab), ort: b / (bahnen - 1), seite: zufall() < 0.5 ? 1 : -1 });
    wirf(was, bahn);
    // Zwei werfen: Das zweite Ding kommt zur selben Zeit, weit genug weg. Nur dann wird dafür gewürfelt.
    if (level.zwei && i + 1 < anzahl && zufall() < level.zwei) {
      const fern = ALLE_BAHNEN.filter((b) => (Math.abs(b - bahn) / (bahnen - 1)) * breite >= WERTE.zwei.abstand);
      wirf(waehle(namen.filter((n) => n !== was)), fern[Math.floor(zufall() * fern.length)]);
      i++;
    }
    const fortschritt = i / Math.max(1, anzahl - 1);
    ab += anfang + (ende - anfang) * fortschritt + zwischen(zufall, streuung as [number, number]);
    vorher = was;
  }
  return liste;
}
