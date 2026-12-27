import { frequenz, liesStimme, type Notiz } from './noten';
import { spieleSchicht } from './schicht';
import { spieleKlang } from './klang';
import type { Instrument, Klang, Stueck } from './typen';

/** Anteil der Notenlänge, der klingt: So bleiben gleiche Töne hintereinander getrennt. */
const KLINGT = 0.94;

export interface Einsatz {
  /** Sekunden ab Beginn des Stücks */
  zeit: number;
  spiele(kontext: BaseAudioContext, ziel: AudioNode, t: number): void;
}

export interface Partitur {
  dauer: number;
  einsaetze: Einsatz[];
}

export interface Orchester {
  instrumente: Record<string, Instrument>;
  schlagwerk: Record<string, Klang>;
}

function note(n: Notiz, instrument: Instrument, sechzehntel: number): Einsatz {
  const { hoechstens, ...klangfarbe } = instrument;
  const dauer = Math.min(n.laenge * sechzehntel * KLINGT, hoechstens ?? Infinity);
  const schicht = { ...klangfarbe, dauer, tonhoehe: [frequenz(n.name)] };
  return { zeit: n.start * sechzehntel, spiele: (kontext, ziel, t) => spieleSchicht(kontext, ziel, schicht, t) };
}

function schlag(n: Notiz, klang: Klang, sechzehntel: number): Einsatz {
  return { zeit: n.start * sechzehntel, spiele: (kontext, ziel, t) => spieleKlang(kontext, ziel, klang, t) };
}

/** Macht aus dem Notentext eine nach Zeit sortierte Liste von Einsätzen. */
export function lesePartitur(stueck: Stueck, orchester: Orchester): Partitur {
  const sechzehntel = 60 / stueck.tempo / 4;
  const stimmen = (['melodie', 'begleitung', 'bass'] as const).flatMap((stimme) => {
    const instrument = orchester.instrumente[stueck.instrumente[stimme]];
    return liesStimme(stueck[stimme]).map((n) => note(n, instrument, sechzehntel));
  });
  const schlaege = liesStimme(stueck.schlagwerk).map((n) => schlag(n, orchester.schlagwerk[n.name], sechzehntel));
  return {
    dauer: stueck.melodie.length * stueck.takt * sechzehntel,
    einsaetze: [...stimmen, ...schlaege].sort((a, b) => a.zeit - b.zeit),
  };
}
