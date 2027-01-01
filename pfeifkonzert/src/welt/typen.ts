import type { Wer } from '../../../gemeinsam/figuren/wer';
import type { Stand } from './stand';

export type { Wer };

/** Die fünf Melodien, je vorwärts und rückwärts */
export type Zauber = 'auf' | 'zu' | 'hell' | 'finster' | 'leicht' | 'schwer' | 'hart' | 'weich' | 'laut' | 'leise';
/** Eine Melodie heißt nach ihrer Richtung nach vorne. */
export type Paar = 'auf' | 'hell' | 'leicht' | 'hart' | 'laut';
/** Die drei Wörter, die nur am richtigen Ort wirken */
export type Wort = 'cafe' | 'dach' | 'chef';
/** Was man aus Spaß pfeift */
export type Jux = 'haha' | 'affe' | 'gaga' | 'cdef';

/** Was vier Töne ergeben */
export type Ruf =
  | { art: 'zauber'; zauber: Zauber }
  | { art: 'wort'; wort: Wort }
  | { art: 'jux'; jux: Jux }
  | { art: 'schief' };

export type Pose =
  | 'stehen'
  | 'gehen'
  | 'pfeifen'
  | 'stumm'
  | 'staunen'
  | 'ducken'
  | 'hupfen'
  | 'sitzen'
  | 'schlafen'
  | 'fressen'
  | 'lachen'
  | 'finster'
  | 'stupsen'
  | 'tragen';

/** Danach richtet sich die Antwort, wenn ein Raum selber nichts weiß. */
export type Zielart = 'ding' | 'jemand' | 'stab' | 'selbst';

/** Etwas, worauf man stupsen und pfeifen kann */
export interface Ziel {
  id: string;
  art: Zielart;
  /** Raumkoordinate, nach ihr wird ausgesucht, was am nächsten ist */
  x: number;
  /** So viel weiter als üblich reicht es nach beiden Seiten (große Dinge). */
  weit?: number;
  /** Dinge aus den Raumdaten, um die die goldenen Eckerl stehen. Ohne Angabe das Ding mit der Kennung. */
  dinge?: string[];
  /** Eigener Kasten [links, oben, breit, hoch], wenn es kein Ding dazu gibt */
  kasten?: [number, number, number, number];
  /** Höher geht vor, auch wenn etwas anderes näher ist. */
  vorrang?: number;
  /** Führt hinaus: Antippen geht auch über die Grenze des Raums. */
  ausgang?: boolean;
}

/** Eingabe für genau einen Schritt. Was fehlt, ist nicht gedrückt. */
export interface Eingabe {
  /** gehalten */
  gehe?: -1 | 0 | 1;
  /** Hingetippt: Raumkoordinate */
  gehZu?: number;
  /** Ein Ziel angetippt: aussuchen und hingehen */
  ziel?: string;
  naechstesZiel?: -1 | 1;
  stupsen?: boolean;
  /** 0 = tiefes C bis 7 = hohes C */
  ton?: number;
  zurueck?: boolean;
  /** Pfeifheft auf oder zu */
  heft?: boolean;
  blaettern?: -1 | 1;
  /** „Nur wenn es sein muss“ auf oder zu */
  loesung?: boolean;
  weiter?: boolean;
  /** Eine Taste, die kein Ton ist, derzeit nur „K“ */
  buchstabe?: string;
  /** Antwort auf das Ereignis musikHalt: nach so vielen Sekunden ist Stille. */
  musikDauer?: number;
}

/** Was in einem Schritt passiert ist, für Bild und Ton */
export type Ereignis =
  /** Selbst gepfiffen */
  | { art: 'ton'; nr: number }
  /** Ein Ton, der vorsummt oder den jemand anderer pfeift */
  | { art: 'summ'; nr: number }
  | { art: 'schief' }
  | { art: 'klang'; name: string }
  | { art: 'sagt'; wer: string; text: string }
  | { art: 'musikHalt' }
  | { art: 'raum'; raum: string }
  /** Hierher geht es, aber den Raum gibt es (noch) nicht. */
  | { art: 'anschluss'; raum: string }
  | { art: 'gelernt'; paar: Paar }
  /** Wer lange hängt: Das Heft glänzt, dort steht die Lösung. */
  | { art: 'heftwink' }
  /** Harter Schnitt, kurz schwarz */
  | { art: 'schnitt' }
  | { art: 'gespeichert'; stand: Stand }
  /** Mit dieser Figur ist man durch. */
  | { art: 'durch' }
  /** Aus dem Spiel hinaus, etwa zur Figurenwahl */
  | { art: 'hinaus'; nach: string };

export interface Blase {
  wer: string;
  text: string;
  /** Gespräch: bleibt, bis man weiterdrückt */
  wartet: boolean;
  /** Schritt, ab dem sie weg ist */
  bis: number;
  klein?: boolean;
}

export interface Figurstand {
  /** im Raum zu sehen */
  da: boolean;
  x: number;
  /** Fußlinie, wenn sie nicht am Boden oder Weg steht (gesprungen, geschwebt) */
  y?: number;
  blick: 1 | -1;
  geht: boolean;
  /** kurz eingenommene Haltung */
  kurz?: { pose: Pose; bis: number };
  /** Haltung, die bleibt, bis man geht oder den Raum wechselt */
  dauer?: Pose;
}
