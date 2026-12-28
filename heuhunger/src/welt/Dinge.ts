import type { Rechteck } from './typen';

export interface Gatter {
  ziffer: string;
  spalte: number;
  x: number;
  oben: number;
  unten: number;
  /** 0 = zu, 1 = ganz oben. */
  offen: number;
  /** Oben eingerastet: geht nicht mehr zu. */
  rastet: boolean;
}

export interface Steg extends Rechteck {
  ziffer: string;
  da: boolean;
}

export type Schalterart = 'platte' | 'riegel' | 'hebel' | 'ziel' | 'station';

export interface Schalter extends Rechteck {
  zeichen: string;
  art: Schalterart;
  an: boolean;
  noetig: number;
}

export interface Fundstueck extends Rechteck {
  art: 'salat' | 'leckerli' | 'blatt';
  weg: boolean;
  /** Nur beim großen Salatblatt: wohin es zurückkehrt, wenn Muffin erwischt wird. */
  heim?: { x: number; y: number };
  /** Sekunden, die es verlassen abseits seines Platzes liegt. */
  verlassen?: number;
}

export interface Pflanze extends Rechteck {
  art: string;
  /** Sekunden bis zum Nachwachsen, 0 = steht. */
  nach: number;
}

export interface Roboter extends Rechteck {
  richtung: 1 | -1;
  an: boolean;
  saugt: number;
}

export interface Ereignis {
  art: string;
  wer?: string;
  x: number;
  y: number;
  wert?: number;
}
