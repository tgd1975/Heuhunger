import type { Wer } from '../../../gemeinsam/figuren/wer';

export type { Wer } from '../../../gemeinsam/figuren/wer';
export type Zufall = () => number;

/** Was eine Person in einem Schritt drückt. `neu` nur im ersten Schritt nach dem Druck. */
export interface Eingabe {
  links: boolean;
  rechts: boolean;
  runter: boolean;
  sprung: boolean;
  niesen: boolean;
  neu: { sprung: boolean; niesen: boolean };
}

export type Eingaben = Partial<Record<Wer, Eingabe>>;

export const NICHTS: Eingabe = { links: false, rechts: false, runter: false, sprung: false, niesen: false, neu: { sprung: false, niesen: false } };

export type Gegnerart = 'lurch' | 'hupflurch';
export type Blasenart = 'klein' | 'gross';

export interface Leveldaten {
  id: string;
  name: string;
  /** Kulisse, Bild hatschi-bad-<bad>.png */
  bad: string;
  /** Aussehen der Bretter */
  brett: string;
  /** Aussehen der Mauern im Bad, ohne Angabe wie die Wand */
  mauer?: string;
  karte: string[];
  stroemung: string[];
}

/** Was in einem Schritt geschehen ist. Bild und Ton reagieren darauf, die Welt selbst nie. */
export type Ereignis =
  | { art: 'niest'; wer: Wer; x: number; y: number }
  | { art: 'springt'; wer: Wer; x: number; y: number }
  | { art: 'landet'; wer: Wer; x: number; y: number }
  | { art: 'hupft'; wer: Wer; x: number; y: number; blase: number }
  | { art: 'faengt'; x: number; y: number; anzahl: number }
  | { art: 'platzt'; wer?: Wer; x: number; y: number; r: number; glied: number; gegner: number; punkte: number }
  | { art: 'kette'; wer: Wer; x: number; y: number; gegner: number }
  | { art: 'befreit'; x: number; y: number }
  | { art: 'wickelt'; wer: Wer; x: number; y: number }
  | { art: 'ausgewickelt'; wer: Wer; x: number; y: number }
  | { art: 'doppelplatzer'; x: number; y: number; punkte: number }
  | { art: 'futter'; x: number; y: number }
  | { art: 'nimmt'; wer: Wer; was: string; punkte: number; x: number; y: number }
  | { art: 'erwischt'; wer: Wer; x: number; y: number; herzen: number }
  | { art: 'draussen'; wer: Wer }
  | { art: 'zurueck'; wer: Wer; x: number; y: number }
  | { art: 'beeil' }
  | { art: 'roboter'; kommt: boolean }
  | { art: 'schluckt'; x: number; y: number }
  | { art: 'sauber' }
  | { art: 'geschafft' }
  | { art: 'gescheitert' };
