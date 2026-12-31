import { frequenz } from './noten';
import { KLANGSTAEBE } from './partitur';
import type { Klang } from './typen';

/** So lang klingt ein Ton, den man pfeift. */
export const STABDAUER = 0.35;

/** Ein Klangstab (0 = tiefes C bis 7 = hohes C): weich angeschlagen, mit etwas Oberton. */
export function stabklang(nr: number, dauer = STABDAUER): Klang {
  const hoehe = frequenz(KLANGSTAEBE[nr]);
  const huelle = { dauer, an: 0.004, halten: 0.25 };
  return {
    laut: 0.3,
    schichten: [
      { form: 'triangle', laut: 0.85, tonhoehe: [hoehe], ...huelle },
      { form: 'sine', laut: 0.2, tonhoehe: [hoehe * 2], ...huelle },
    ],
  };
}

/** Vier Töne, die keine Melodie sind: zwei Töne knapp nebeneinander, die ein bisserl absacken. */
export function schiefklang(): Klang {
  const huelle = { dauer: 0.45, an: 0.02, halten: 0.3 };
  return {
    laut: 0.22,
    schichten: [
      { form: 'triangle', laut: 0.8, tonhoehe: [370, 349], ...huelle },
      { form: 'triangle', laut: 0.6, tonhoehe: [392, 370], ...huelle },
    ],
  };
}
