import griffe from '../../daten/griffe.json';
import regeln from '../../daten/regeln.json';
import { klemme } from './rechnen';
import type { Runde } from './Runde';
import type { Griffart, Rundenart } from './typen';
import { WERTE } from './werte';

const N = regeln.note;
const U = regeln.coup.uebNoch;
export type Note = 'flott' | 'gehtso' | 'ueben';
export type Wertart = 'treffer' | 'tempo' | 'ruhe';
const RANG: Note[] = ['ueben', 'gehtso', 'flott'];
/** Gegen Rundungsfehler beim Umrechnen auf die Schwellen */
const HAARBREIT = 1e-9;

export interface Ergebnis {
  griff: Rundenart;
  punkte: number;
  stuecke: number;
  geklirrt: number;
  /** Wie oft es wem zu lange gedauert hat */
  gefiept: number;
  /** So viele Fiepen waren auch ein Fehlversuch */
  vergeigt: number;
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
  /** Nur im Coup: was deutlich schlechter geklappt hat als der Rest */
  ueben?: Griffart;
  /** Wo die Schwierigkeit am Schluss gestanden ist */
  koennen: number;
}

function mittel(werte: number[]): number | undefined {
  return werte.length ? werte.reduce((a, b) => a + b, 0) / werte.length : undefined;
}

/**
 * Ein Wert, auf seine Schwellen umgerechnet: 0 ist gerade noch zu üben, 1 gerade schon flott.
 * So lassen sich Stücke aus verschiedenen Spielarten mitteln.
 */
function anteil(wert: number, flott: number, ueben: number): number {
  return (wert - ueben) / (flott - ueben);
}

function benote(q: number): Note {
  return q >= 1 - HAARBREIT ? 'flott' : q <= HAARBREIT ? 'ueben' : 'gehtso';
}

const trefferAnteil = (quote: number): number => anteil(quote, N.quote.flott, N.quote.ueben);

/** Tempo und ruhige Hand, jedes Stück an seiner eigenen Spielart gemessen. Bei Zeiten ist weniger besser. */
function handAnteile(runde: Runde, nur?: Griffart): { tempo: number[]; ruhe: number[] } {
  const stuecke = runde.geholt.map((art, i) => ({ art, ms: runde.zeiten[i], ruhe: runde.ruhe[i] })).filter((s) => !nur || s.art === nur);
  return {
    tempo: stuecke.map(({ art, ms }) => anteil(-ms, -WERTE[art].note.tempoMs.flott, -WERTE[art].note.tempoMs.ueben)),
    ruhe: stuecke.map(({ art, ruhe }) => anteil(ruhe, WERTE[art].note.ruhe.flott, WERTE[art].note.ruhe.ueben)),
  };
}

/** Wie gut eine Spielart gelaufen ist, 0 bis 1: das Mittel der drei Werte, aber nie besser als die Treffer. */
function wertung(stuecke: number, fehl: number, tempo: number[], ruhe: number[]): number {
  if (!stuecke) return 0;
  const teile = [trefferAnteil(stuecke / (stuecke + fehl)), mittel(tempo)!, mittel(ruhe)!].map((q) => klemme(q, 0, 1));
  return Math.min(teile[0], mittel(teile)!);
}

/**
 * Die Spielart, die deutlich aus der Reihe fällt. Dafür muss sie oft genug probiert worden sein, oder sie war
 * lange dran und es ist gar nichts geworden. Fällt nichts auf, kommt nichts zurück.
 */
function uebNoch(runde: Runde): Griffart | undefined {
  const wertungen = (griffe as Griffart[]).flatMap((art) => {
    const { fehl, ms } = runde.bilanz[art] ?? { fehl: 0, ms: 0 };
    const { tempo, ruhe } = handAnteile(runde, art);
    const stuecke = tempo.length;
    const leer = !stuecke && ms >= U.drangewesenMs;
    if (!stuecke && !fehl && !leer) return [];
    return [{ art, wert: wertung(stuecke, fehl, tempo, ruhe), zaehlt: leer || stuecke + fehl >= U.versuche }];
  });
  const [schwach] = wertungen.filter((w) => w.zaehlt).sort((a, b) => a.wert - b.wert);
  if (!schwach || schwach.wert > U.hoechstens) return undefined;
  const rest = mittel(wertungen.filter((w) => w !== schwach).map((w) => w.wert));
  return rest !== undefined && rest - schwach.wert >= U.abstand ? schwach.art : undefined;
}

export function werteAus(runde: Runde): Ergebnis {
  const { art: griff, punkte, stuecke, geklirrt, gefiept, vergeigt, entwischt, laengsteSerie, schwierigkeit: koennen } = runde;
  const alles = stuecke + geklirrt + entwischt + vergeigt;
  const quote = alles ? stuecke / alles : 0;
  const mittelMs = mittel(runde.zeiten);
  const ruhe = mittel(runde.ruhe);
  const ergebnis = {
    griff, punkte, stuecke, geklirrt, gefiept, vergeigt, entwischt, laengsteSerie, quote, mittelMs, ruhe, koennen,
    ueben: griff === 'coup' ? uebNoch(runde) : undefined,
  };
  if (mittelMs === undefined || ruhe === undefined) return { ...ergebnis, note: 'ueben' };
  const hand = handAnteile(runde);
  const noten = {
    treffer: benote(trefferAnteil(quote)),
    tempo: benote(mittel(hand.tempo)!),
    ruhe: benote(mittel(hand.ruhe)!),
  };
  const [, mitte] = Object.values(noten).sort((a, b) => RANG.indexOf(a) - RANG.indexOf(b));
  return { ...ergebnis, noten, note: RANG.indexOf(noten.treffer) < RANG.indexOf(mitte) ? noten.treffer : mitte };
}
