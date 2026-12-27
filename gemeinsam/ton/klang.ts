import { spieleSchicht } from './schicht';
import type { Klang } from './typen';

/** Spielt ein ganzes Klangrezept: alle Schichten gemeinsam, leicht zufällig verstimmt. */
export function spieleKlang(kontext: BaseAudioContext, ziel: AudioNode, klang: Klang, t: number): void {
  const laut = kontext.createGain();
  laut.gain.value = klang.laut;
  laut.connect(ziel);
  const faktor = 1 + (Math.random() * 2 - 1) * (klang.streuung ?? 0);
  for (const s of klang.schichten) spieleSchicht(kontext, laut, s, t, faktor);
}
