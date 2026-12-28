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

const { bahnen, hoechstWeg, erstes, streuung, ohneSchwebendAmSchluss } = WERTE.regen;
const { fall: F, figur, korb, zimmer } = WERTE;
const ALLE_BAHNEN = Array.from({ length: bahnen }, (_, b) => b);

const schwebt = (was: string): boolean => DINGE[was].fall === 'schwebt';

/** Schritte vom Wackeln an der Kante, bis es auf Korbhöhe ist */
const unterwegs = (was: string): number => F.wackelt + (zimmer.boden - korb.hoehe - zimmer.kante) / F[DINGE[was].fall].tempo;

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
  // Ein Ballon braucht so lang, dass ihn spätere Dinge überholen. Dann zählt nicht, was nacheinander abgeworfen wird,
  // sondern was nacheinander unten ankommt.
  const mitBallon = namen.some(schwebt);
  const erreichbar = (was: string, ab: number, kandidaten: number[]): number[] => {
    if (!mitBallon) return kandidaten;
    const zuWeit = (b: number): number =>
      Math.max(
        0,
        ...liste
          .filter((t) => schwebt(was) || schwebt(t.was))
          // Selbst gleichzeitig geht sich noch beides aus, wenn man in der Mitte dazwischen steht.
          .map((t) => Math.abs(b / (bahnen - 1) - t.ort) * breite - figur.tempo * Math.abs(ab + unterwegs(was) - t.ab - unterwegs(t.was)) - 2 * korb.halb),
      );
    const gut = kandidaten.filter((b) => zuWeit(b) <= 0);
    // Geht es sich nirgends aus, dann so nah wie möglich.
    return gut.length ? gut : [kandidaten.reduce((a, b) => (zuWeit(b) < zuWeit(a) ? b : a))];
  };
  /** Am Schluss kommt nichts Schwebendes mehr, sonst wäre es bei der Kontrolle noch in der Luft. */
  const rechtzeitig = (i: number): string[] => (i >= anzahl - ohneSchwebendAmSchluss ? namen.filter((n) => !schwebt(n)) : namen);
  let ab = erstes;
  let bahn = Math.floor(bahnen / 2);
  let vorher = '';
  for (let i = 0; i < anzahl; i++) {
    const sorte = vorher && DINGE[vorher].sorte;
    const nochEins = !!sorte && sorte !== 'leckerli' && zufall() < level.gleiches;
    const erlaubt = rechtzeitig(i);
    const passend = erlaubt.filter((n) => (nochEins ? DINGE[n].sorte === sorte : !vorher || n !== vorher));
    const was = waehle(passend.length ? passend : erlaubt);
    // Nie zweimal auf dieselbe Stelle, und nie weiter weg, als man laufen kann.
    const moeglich = erreichbar(was, ab, ALLE_BAHNEN.filter((b) => b !== bahn && Math.abs(b - bahn) <= weit));
    bahn = moeglich[Math.floor(zufall() * moeglich.length)];
    const wirf = (ding: string, b: number): void => void liste.push({ was: ding, ab: Math.round(ab), ort: b / (bahnen - 1), seite: zufall() < 0.5 ? 1 : -1 });
    wirf(was, bahn);
    // Zwei werfen: Das zweite Ding kommt zur selben Zeit, weit genug weg. Nur dann wird dafür gewürfelt.
    if (level.zwei && i + 1 < anzahl && zufall() < level.zwei) {
      const fern = ALLE_BAHNEN.filter((b) => (Math.abs(b - bahn) / (bahnen - 1)) * breite >= WERTE.zwei.abstand);
      const zweites = waehle(rechtzeitig(i + 1).filter((n) => n !== was));
      const orte = erreichbar(zweites, ab, fern);
      wirf(zweites, orte[Math.floor(zufall() * orte.length)]);
      i++;
    }
    const fortschritt = i / Math.max(1, anzahl - 1);
    ab += anfang + (ende - anfang) * fortschritt + zwischen(zufall, streuung as [number, number]);
    vorher = was;
  }
  return liste;
}
