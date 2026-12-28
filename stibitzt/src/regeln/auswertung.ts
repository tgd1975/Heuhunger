import regeln from '../../daten/regeln.json';
import type { Runde } from './Runde';
import type { Griffart } from './typen';
import { WERTE } from './werte';

const N = regeln.note;
export type Note = 'flott' | 'gehtso' | 'ueben';
export type Wertart = 'treffer' | 'tempo' | 'ruhe';
const RANG: Note[] = ['ueben', 'gehtso', 'flott'];

export interface Ergebnis {
  griff: Griffart;
  punkte: number;
  stuecke: number;
  geklirrt: number;
  /** Beim Tragen und Leuchten: wie oft es wem zu lange gedauert hat */
  gefiept: number;
  entwischt: number;
  laengsteSerie: number;
  /** Anteil der gelungenen Versuche, 0 bis 1 */
  quote: number;
  /** Mittlere Zeit für ein Stück */
  mittelMs?: number;
  /** 0 zittrig bis 1 ruhig */
  ruhe?: number;
  /** Fehlt, wenn gar nichts gelungen ist */
  noten?: Record<Wertart, Note>;
  /** Der mittlere der drei Werte, aber nie besser als die Treffer. Fürs Menü */
  note: Note;
  /** Wo die Schwierigkeit am Schluss gestanden ist */
  koennen: number;
}

function mittel(werte: number[]): number | undefined {
  return werte.length ? werte.reduce((a, b) => a + b, 0) / werte.length : undefined;
}

/** Je größer, desto besser. Für Zeiten beide Seiten mit umgekehrtem Vorzeichen. */
function benote(wert: number, flott: number, ueben: number): Note {
  return wert >= flott ? 'flott' : wert <= ueben ? 'ueben' : 'gehtso';
}

export function werteAus(runde: Runde): Ergebnis {
  const { art: griff, punkte, stuecke, geklirrt, gefiept, entwischt, laengsteSerie, schwierigkeit: koennen } = runde;
  const alles = stuecke + geklirrt + entwischt + runde.vergeigt;
  const quote = alles ? stuecke / alles : 0;
  const mittelMs = mittel(runde.zeiten);
  const ruhe = mittel(runde.ruhe);
  const ergebnis = { griff, punkte, stuecke, geklirrt, gefiept, entwischt, laengsteSerie, quote, mittelMs, ruhe, koennen };
  if (mittelMs === undefined || ruhe === undefined) return { ...ergebnis, note: 'ueben' };
  const { tempoMs: zeit, ruhe: hand } = WERTE[griff].note;
  const noten = {
    treffer: benote(quote, N.quote.flott, N.quote.ueben),
    tempo: benote(-mittelMs, -zeit.flott, -zeit.ueben),
    ruhe: benote(ruhe, hand.flott, hand.ueben),
  };
  const [, mitte] = Object.values(noten).sort((a, b) => RANG.indexOf(a) - RANG.indexOf(b));
  return { ...ergebnis, noten, note: RANG.indexOf(noten.treffer) < RANG.indexOf(mitte) ? noten.treffer : mitte };
}
