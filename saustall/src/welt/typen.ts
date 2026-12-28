import type { Wer } from '../../../gemeinsam/figuren/wer';

export type { Wer } from '../../../gemeinsam/figuren/wer';
export type { Zufall } from '../../../gemeinsam/zufall';

/** Was eine Person in einem Schritt drückt. `neu` nur im ersten Schritt nach dem Druck. */
export interface Eingabe {
  links: boolean;
  rechts: boolean;
  runter: boolean;
  sprung: boolean;
  neu: { sprung: boolean; tun: boolean };
}

export type Eingaben = Partial<Record<Wer, Eingabe>>;

export const NICHTS: Eingabe = { links: false, rechts: false, runter: false, sprung: false, neu: { sprung: false, tun: false } };

export type Sorte = 'waesche' | 'basteln' | 'mist' | 'spielzeug' | 'leckerli';
export type Fallart = 'gerade' | 'schnell' | 'pendelt' | 'segelt' | 'springt';
export type Moebelart = 'kasten' | 'laden' | 'kuebel' | 'kiste' | 'bett';
export type Spielart = 'allein' | 'miteinander' | 'gegeneinander';
export type Urteil = 'saustall' | 'nagut' | 'blitzblank';

/** Ein Ding im Korb. `doppelt`: Es wurde zugeworfen und zählt beim Einräumen zweimal. */
export interface Korbding {
  was: string;
  doppelt: boolean;
}

export interface Leveldaten {
  id: string;
  tag: string;
  name: string;
  moebel: Moebelart[];
  /** Gleiche Saat, gleicher Regen: So bleiben Bestleistungen vergleichbar. */
  saat: number;
  anzahl: number;
  /** Schritte zwischen zwei Dingen, am Anfang und am Ende */
  abstand: [number, number];
  /** Wie oft auf ein Ding eines derselben Sorte folgt */
  gleiches: number;
  /** Welche Dinge fallen, und wie oft im Verhältnis */
  dinge: Record<string, number>;
}

export type Ereignis =
  | { art: 'springt' | 'landet'; wer: Wer; x: number; y: number }
  /** Etwas wackelt oben an der Kante. */
  | { art: 'wackelt'; was: string; x: number }
  | { art: 'faengt' | 'hebtAuf'; wer: Wer; was: string; x: number; y: number; voll: boolean }
  | { art: 'frisst'; wer: Wer; punkte: number; x: number; y: number }
  /** Der Korb ist voll, das Ding springt daneben. */
  | { art: 'prallt'; x: number; y: number }
  | { art: 'liegt'; was: string; x: number; y: number }
  /** Miteinander: aus der Luft gefangen, was die andere Figur geworfen hat. `wer` hat gefangen. */
  | { art: 'doppelt'; wer: Wer; x: number; y: number }
  /** `nr` zählt gleiche Dinge, die auf einmal hineinkommen, ab 1. `doppelt` nur bei einem zugeworfenen Ding. */
  | { art: 'raeumtEin'; wer: Wer; moebel: Moebelart; was: string; nr: number; punkte: number; x: number; y: number; doppelt?: true }
  | { art: 'stapel'; wer: Wer; anzahl: number; punkte: number; x: number; y: number }
  | { art: 'stopft'; wer: Wer; was: string; punkte: number; x: number; y: number }
  | { art: 'klappert'; moebel: Moebelart; x: number }
  | { art: 'wirft'; wer: Wer; x: number; y: number }
  /** Gegeneinander: So viel Mist fliegt auf die andere Seite. */
  | { art: 'schickt'; von: Wer; anzahl: number }
  | { art: 'endspurt' }
  | { art: 'tuer' };
