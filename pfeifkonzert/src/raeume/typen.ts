import type { Szene } from '../welt/szene';
import type { Pose, Ruf, Wer, Ziel, Zauber } from '../welt/typen';
import type { Welt } from '../welt/Welt';

/** Aus daten/raeume/<raum>.json: wo welches Ding mit der Mitte seiner Unterkante sitzt. */
export interface Dingdaten {
  bild: string;
  x: number;
  y: number;
  ebene: number;
  zustand?: string;
}

export interface Raumdaten {
  breite: number;
  boden: number;
  /** Knickpunkte [x, y], auf denen man geht */
  weg?: number[][];
  dinge: Record<string, Dingdaten>;
}

/** Wie ein Ding gerade ausschaut. Nur ein Text ist der Zustand; „weg“ heißt nicht zu sehen. */
export type Dingstand = string | { zustand?: string; x?: number; y?: number };

/**
 * Antwort eines Raums auf eine Melodie:
 * 'wirkt' – es hat etwas bewirkt, das Bild kommt ins Heft
 * 'nein' – nur ein Spruch, ohne Wirkung
 * 'schon' – „Das ist schon so“
 * eine Szene – wirkt und läuft ab
 * undefined – der Raum weiß nichts, dann antwortet „Überall“
 */
export type Antwort = 'wirkt' | 'nein' | 'schon' | Szene | undefined;

/** Etwas, das seine Melodie vorsummt */
export interface Summquelle {
  paar: 'auf' | 'hell' | 'leicht' | 'hart' | 'laut';
  /** Ding, über dem die Noten stehen */
  ding: string;
  x: number;
  weit?: number;
}

/** Wo die andere Figur ist */
export type Begleiter =
  /** geht hinterher */
  | { folgt: true; ziel?: boolean }
  /** bleibt an einer Stelle */
  | { x: number; blick?: 1 | -1; pose?: Pose; ziel?: boolean };

/** Ein Schritt in der Geschichte, für die Hinweisleiter. Die Texte stehen unter der Kennung in daten/hinweise.json. */
export interface Raetsel {
  id: string;
  /** Platz in der Geschichte: Gefragt wird immer nach dem kleinsten offenen. */
  nr: number;
  wer?: Wer;
  /** Ohne Angabe immer offen */
  offen?(w: Welt): boolean;
  fertig(w: Welt): boolean;
  /** Die Sätze passen nur in diesem Raum oder diesen Räumen. Woanders hört man zuerst, dass es im ersten davon weitergeht. */
  nurIn?: string | string[];
  /** Ohne Heft macht es nach dem zweiten Hinweis die andere Figur vor. */
  vormachen?(w: Welt): Szene;
  /** Statt der Sätze: ein Wink ohne Worte, `stufe` zählt von 0 (Pfeifkonzert). */
  hilf?(w: Welt, stufe: number): void;
}

/** Ein Raum, für eine oder beide Figuren. Er hat keinen eigenen Zustand: alles kommt aus dem Stand der Welt. */
export interface Raum {
  id: string;
  /** Für „WEITER: …“ bei der Figurenwahl */
  name: string;
  /** Nur zum Anschauen: Was hier geschieht, kommt nicht in den Spielstand. */
  nieSpeichern?: boolean;
  daten: Raumdaten;
  /** Hintergrundbild ohne „pfeifkonzert-“, sonst die Kennung */
  kulisse?(w: Welt): string;
  /** Finster: Figuren und Dinge sind nur Schatten. */
  finster?(w: Welt): boolean;
  /** Schlüssel unter „wann“ in daten/musik.json, null heißt still */
  musik?(w: Welt): string | null;
  /** So weit kommt man zu Fuß */
  grenzen?(w: Welt): [number, number];
  /** Jemand geht gegen die linke (-1) oder rechte (1) Grenze. */
  anDerGrenze?(w: Welt, seite: -1 | 1): Szene | void;
  /** Fußlinie an dieser Stelle, ohne Angabe nach „weg“ oder „boden“ */
  hoehe?(w: Welt, x: number): number;
  /** Wo man steht, wenn man aus `von` kommt */
  ankunft(w: Welt, von: string): number;
  /** Zustände, die vom Eintrag in den Raumdaten abweichen */
  dinge(w: Welt): Record<string, Dingstand>;
  /** Alles, was eine Antwort hat, ohne die Figuren */
  ziele(w: Welt): Ziel[];
  stupse(w: Welt, ziel: Ziel): Szene | void;
  pfeife(w: Welt, ziel: Ziel, zauber: Zauber): Antwort;
  /** Geht allem vor, egal was ausgesucht ist: Wörter (CAFE, DACH, CHEF), Vorspiel. true heißt beantwortet. */
  vorab?(w: Welt, ruf: Ruf, ziel: Ziel | undefined): Szene | boolean;
  /** Hier meint Brownie zuerst sich selbst, auch wenn etwas anderes in Reichweite ist. */
  selbstZuerst?(w: Welt): boolean;
  summen?(w: Welt): Summquelle[];
  /** Töne, deren Klangstäbe der Reihe nach blinken (Vorspiel) */
  blinkt?(w: Welt): number[] | undefined;
  /** Stellen, an denen Noten wippen, ohne dass dort etwas vorsummt */
  notenbei?(w: Welt): { x: number; y: number }[];
  /** Dinge, an denen es glitzert */
  glaenzt?(w: Welt): string[];
  /** Jeder Schritt, in dem keine Szene läuft */
  schritt?(w: Welt): void;
  betreten?(w: Welt, von: string): Szene | void;
  /** Wo die andere Figur ist, null oder ohne Angabe: nicht hier */
  begleiter?(w: Welt): Begleiter | null;
  /** Von wo aus jemand spricht, der keine Figur und kein Ding ist: Raumkoordinate des Kopfs */
  sprecher?(w: Welt, wer: string): { x: number; y: number } | undefined;
  /** Eine Taste, die kein Ton ist (K auf der Stiege). true heißt beantwortet. */
  buchstabe?(w: Welt, buchstabe: string): boolean;
  raetsel: Raetsel[];
}
