import type { Wer } from '../../../gemeinsam/figuren/wer';

export type { Wer };
export type Haltung = 'normal' | 'kriechen' | 'maennchen';

export interface Rechteck {
  x: number;
  y: number;
  b: number;
  h: number;
}

/** Zustand der Tasten in einem Schritt. `neu` enthält nur frisch gedrückte. */
export interface Eingabe {
  links: boolean;
  rechts: boolean;
  hoch: boolean;
  runter: boolean;
  sprung: boolean;
  sinn: boolean;
  fressen: boolean;
  neu: { sprung: boolean; fressen: boolean; wechsel: boolean; pfiff: boolean };
}

export const RUHE: Eingabe = {
  links: false,
  rechts: false,
  hoch: false,
  runter: false,
  sprung: false,
  sinn: false,
  fressen: false,
  neu: { sprung: false, fressen: false, wechsel: false, pfiff: false },
};

/** Zu zweit bekommt jede Figur ihre eigene Eingabe. */
export type Paareingabe = Record<Wer, Eingabe>;

export interface Sprechtext {
  wer: Wer;
  /** Spalte, ab der die Figur das sagt. */
  x: number;
  /** Nur zwischen diesen Zeilen der Karte, für Level, die in die Höhe gehen. */
  zeilen?: number[];
  text: string;
  /** Wartet auf ein Ereignis statt auf eine Spalte. */
  bei?: string;
}

export interface Hilfetext {
  von: number;
  bis: number;
  /** Nur zwischen diesen Zeilen der Karte, für Level, die in die Höhe gehen. */
  zeilen?: number[];
  text: string;
  wer?: Wer;
  /** Ersetzt den Text, wenn zwei Personen spielen. Leer: dann kein Hinweis. */
  zuZweit?: string;
}

export interface Blickgefahr {
  art: 'fuesse' | 'vogel';
  von: number;
  bis: number;
  ruhe: number;
  warnung: number;
  aktiv: number;
}

export interface Leveldaten {
  id: string;
  welt: string;
  figuren: Wer[];
  karte: string[];
  /** Schalterzeichen -> Gatter- oder Stegziffern. Ein Gatter braucht alle seine Schalter. */
  verbindungen?: Record<string, string[]>;
  /** Gatter, unter denen ein Spalt für Muffin bleibt. */
  spalt?: string[];
  /** Platten, die mehr als Gewicht 1 brauchen. */
  schwer?: Record<string, number>;
  /** Muffins Reichweite ohne Deckung in Kacheln. */
  mut: number;
  /** Über diese Spalte geht Muffin erst, wenn er in diesem Level einmal geschaut hat. */
  erstSchauen?: number;
  /** Über diese Spalten geht Brownie nur, solange Muffins Markierungen leuchten. */
  blickNoetig?: number[];
  /** Gatter, die offen bleiben, sobald eine Figur hindurch ist. */
  rastet?: string[];
  treffen?: boolean;
  gefahr?: Blickgefahr;
  /** Gartenlevel: Spielzeit in Sekunden. */
  zeit?: number;
  texte?: Sprechtext[];
  hilfe?: Hilfetext[];
}

export interface Figurwerte {
  tempo: number;
  kriechtempo: number;
  sprung: number;
}

export interface Bewegungswerte {
  schwerkraft: number;
  popcornSprung: number;
  popcornSekunden: number;
  naeheKacheln: number;
  schiebetempo: number;
  /** So lange muss man weiterschieben, um Futter von einer gedrückten Platte zu bringen. */
  rastSekunden: number;
  nachschubSekunden: number;
  /** Nach so vielen Sekunden kehrt ein liegen gelassenes Salatblatt heim. */
  blattHeimSekunden: number;
  boottempo: number;
  /** Tempo, mit dem ein leeres Boot zur gespielten Figur treibt, und nach wie vielen Sekunden es beginnt. */
  treibtempo: number;
  treibtNach: number;
  /** Zu zweit: So nah am Wasser gilt eine Figur als wartend, dann kommt das leere Boot zu ihr. */
  uferKacheln: number;
  robotertempo: number;
  /** Sekunden, die der Roboter an einem Haufen alten Heus hängt. */
  roboterSaugt: number;
  sichtSekunden: number;
  schnupperKacheln: number;
  muffin: Figurwerte;
  brownie: Figurwerte;
}

export interface Bissstufe {
  b: number;
  h: number;
  gewicht: number;
}

export interface Futterart {
  zeichen: string;
  stufen: Bissstufe[];
  schiebbar?: boolean;
  /** Kommt am alten Platz wieder, wenn es aufgefressen ist. */
  nachschub?: boolean;
  rollt?: boolean;
  steckt?: boolean;
  zuZweit?: boolean;
  /** Ab dieser Bissstufe schwimmt es und trägt Figuren. */
  bootAb?: number;
  duftet?: number;
  koeder?: boolean;
  bissSekunden: number;
}

export type Futterdaten = Record<string, Futterart>;

export interface Pflanzenart {
  zeichen: string;
  punkte: number;
  giftig?: boolean;
  blaeht?: boolean;
}

export interface Spieldaten {
  bewegung: Bewegungswerte;
  futter: Futterdaten;
  pflanzen: Record<string, Pflanzenart>;
}
