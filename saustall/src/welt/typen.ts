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
export type Fallart = 'gerade' | 'schnell' | 'pendelt' | 'segelt' | 'springt' | 'schwebt';
export type Moebelart = 'kasten' | 'laden' | 'kuebel' | 'kiste' | 'bett';
export type Spielart = 'allein' | 'miteinander' | 'gegeneinander';
export type Urteil = 'saustall' | 'nagut' | 'blitzblank';

/** Ein Ding im Korb. `doppelt`: Es wurde zugeworfen und zählt beim Einräumen zweimal. */
export interface Korbding {
  was: string;
  doppelt: boolean;
  /** Nur bei der Einzelsocke: Schritte, bis sie heraushupft */
  uhr?: number;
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
  /** Zwei werfen: So oft kommt mit einem Ding gleichzeitig ein zweites, als Anteil. Ohne das wirft nur ein Kind. */
  zwei?: number;
  /** Wer außer dem Regen noch kommt, und wann. Eigener Plan, der am Regen nichts verschiebt. */
  stoerer?: Stoerplan[];
  /** Nur die Kulisse ist finster, an den Regeln ändert das nichts. */
  nacht?: boolean;
}

/** `ab`: Schritt, in dem er sich ankündigt */
export type Stoerplan =
  /** Kommt am Boden von dieser Seite. Gegeneinander immer von der Außenwand. */
  | { art: 'sauger'; ab: number; von: 'links' | 'rechts' }
  /** Ort zwischen 0 und 1 wie beim Regen */
  | { art: 'polster'; ab: number; ort: number }
  /** Das Kind setzt sich telefonierend auf dieses Möbel. Nie aufs Bett. */
  | { art: 'zu'; ab: number; moebel: Moebelart };

export type Stoerart = Stoerplan['art'];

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
  /** Ein Störenfried kündigt sich an. */
  | { art: 'sauger'; x: number; richtung: 1 | -1 }
  | { art: 'polster'; x: number }
  | { art: 'schluckt'; was: string; x: number; y: number }
  /** Sie ist über den Saugroboter gesprungen. */
  | { art: 'drueber'; wer: Wer; x: number; y: number }
  /** Die Oma ruft an: Gleich ist dieses Möbel besetzt. */
  | { art: 'telefon'; moebel: Moebelart; x: number }
  /** Das Kind sitzt, ab jetzt geht nichts hinein. */
  | { art: 'setzt'; moebel: Moebelart; x: number }
  /** Knopf an einem besetzten Möbel. Es klappert nur. */
  | { art: 'besetzt'; moebel: Moebelart; x: number }
  /** Die Einzelsocke zappelt im Korb, und dann ist sie heraußen. */
  | { art: 'zappelt' | 'hupft'; wer: Wer; x: number; y: number }
  /** Der Polster löst sich in Federn auf. */
  | { art: 'federn'; x: number; y: number }
  /** Der Korb kippt um, alles liegt rundherum. */
  | { art: 'kippt'; wer: Wer; durch: Stoerart; x: number; y: number }
  | { art: 'endspurt' }
  | { art: 'tuer' };
