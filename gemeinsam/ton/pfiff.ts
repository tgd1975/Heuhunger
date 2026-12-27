import type { Klang } from './typen';

export interface Pfiff {
  von: number;
  bis: number;
  dauer: number;
  anzahl: number;
}

/** Baut aus den Pfeifwerten eines Meerschweinchens ein Klangrezept. */
export function pfiffklang(p: Pfiff): Klang {
  const mal = { anzahl: p.anzahl, abstand: p.dauer * 1.25 };
  const verlauf = { dauer: p.dauer, an: p.dauer * 0.3, halten: 0.5, mal };
  return {
    laut: 0.3,
    streuung: 0.03,
    schichten: [
      { form: 'triangle', laut: 0.8, tonhoehe: [p.von, p.bis], ...verlauf },
      { form: 'sine', laut: 0.2, tonhoehe: [p.von * 2, p.bis * 2], ...verlauf },
    ],
  };
}
