import regeln from '../../daten/regeln.json';

const T = regeln.tempo;
export type Ausgang = 'treffer' | 'verpasst' | 'daneben';

/** Stellt sich aufs Kind ein: Treffer machen das Spiel schneller, Fehler machen es deutlich gemütlicher. */
export function passeAn(anpassung: number, ausgang: Ausgang, reaktionMs = Infinity): number {
  const faktor = ausgang === 'treffer' ? (reaktionMs <= T.flottMs ? T.flotterTreffer : T.treffer) : T[ausgang];
  return Math.min(T.groesstes, Math.max(T.kleinstes, anpassung * faktor));
}

/** Gesamttempo: Grundtempo der Stufe, dazu der Anstieg über die Runde und die Anpassung. */
export function tempo(stufentempo: number, zeitMs: number, anpassung: number): number {
  return stufentempo * (1 + T.steigerung * Math.min(1, zeitMs / regeln.rundeMs)) * anpassung;
}

/** Je höher das Tempo, desto kürzer, aber nie kürzer als `mindestens`. */
export function dauer(grundMs: number, t: number, mindestens = 0): number {
  return Math.max(mindestens, grundMs / t);
}
