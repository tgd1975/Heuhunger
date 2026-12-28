import type { Wer } from '../../../gemeinsam/figuren/wer';

export type { Wer } from '../../../gemeinsam/figuren/wer';
export type { Zufall } from '../../../gemeinsam/zufall';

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

export type Gegnerart = 'lurch' | 'hupflurch' | 'flankerl' | 'einzelsocke' | 'kluppe' | 'sockenkoenig' | 'oberlurch';
export type Blasenart = 'klein' | 'gross';
/** nies: geniest. Die anderen schweben von selbst herein. */
export type Blasensorte = 'nies' | 'wasser' | 'foehn' | 'buchstabe' | 'hilfe';
export type Fundstueck = 'shampoo' | 'schwamm' | 'ente';

/** Was im Level von selbst auftaucht. Feld und Zeit in Schritten seit Beginn. */
export interface Auftritt {
  spalte: number;
  zeile: number;
  ab: number;
}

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
  /** Wasser- und Föhnblasen. `alle`: so lange nach dem Platzen kommt die nächste. */
  besucher?: (Auftritt & { sorte: Blasensorte; alle: number })[];
  fundstuecke?: (Auftritt & { was: Fundstueck })[];
  /** Hier schweben H, E und U herum. */
  buchstaben?: boolean;
  /** Die zweite Strömung, und nach wie vielen Schritten gewechselt wird */
  stroemung2?: string[];
  umschwungAlle?: number;
  /** So lange bleibt jemand in der Blase, statt der üblichen Zeit */
  gefangenZeit?: number;
  /** So lange kann man am Ende sammeln */
  sammelZeit?: number;
  /** Der Roboter wohnt hier: Er ist gleich da und kommt immer wieder. */
  roboterDaheim?: boolean;
  /** Es ist finster, nur Blasen, Figuren, Futter und Augen leuchten. */
  finster?: boolean;
  /** Statt der üblichen Minute, bis der Roboter kommt */
  troedelZeit?: number;
  /** Kein Level, sondern das Zimmer voller Salat */
  bonus?: boolean;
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
  | { art: 'besuch'; sorte: Blasensorte; x: number; y: number }
  | { art: 'wirkung'; sorte: Blasensorte; wer: Wer; x: number; y: number; zeichen?: string }
  | { art: 'weggetragen'; durch: 'wasser' | 'wind'; wer: Wer; x: number; y: number; anzahl: number; punkte: number }
  | { art: 'heu' }
  | { art: 'umlauf'; wer: Wer; x: number }
  | { art: 'findet'; wer: Wer; was: Fundstueck; x: number; y: number }
  | { art: 'ente'; wer: Wer; x: number; y: number }
  | { art: 'warnt'; wen: Gegnerart; x: number; y: number }
  | { art: 'schnalzt'; x: number; y: number }
  | { art: 'stampft'; x: number; y: number }
  | { art: 'wirft'; x: number; y: number }
  | { art: 'klebt'; x: number; y: number }
  | { art: 'trifft'; x: number; y: number; schaden: number; leben: number }
  | { art: 'besiegt'; x: number; y: number; punkte: number }
  | { art: 'knirscht'; x: number; y: number }
  | { art: 'broeselt'; x: number; y: number }
  | { art: 'federt'; x: number; y: number }
  | { art: 'umschwung'; jetzt: boolean }
  | { art: 'heimweh'; x: number; y: number }
  | { art: 'waechst'; x: number; y: number }
  | { art: 'geschafft' }
  | { art: 'gescheitert' };
