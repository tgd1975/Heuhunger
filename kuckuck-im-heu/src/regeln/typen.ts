/** Kennung einer Taste in daten/tastensaetze, etwa „Q“ oder „HOCH“. */
export type Taste = string;
export type Gastart = 'muffin' | 'brownie' | 'roboter';
/** Liefert Zahlen von 0 bis unter 1. Im Spiel Math.random, im Test ein wiederholbarer Würfel. */
export type Zufall = () => number;

export interface Stufe {
  id: string;
  /** Tempo zu Beginn, 1 ist normal */
  tempo: number;
  buchstaben: 'immer' | 'verschwinden';
  /** Mit Gästen, für die man eine Taste halten muss */
  zuZweit: boolean;
  verschwindenAbMs?: number;
  verschwindenAlleMs?: number;
}

/**
 * nase: kündigt sich an · da: schaut heraus · wartet: will, dass man die Taste hält · haelt: Taste ist gehalten
 * mampft, saugt: hat Salat bekommen · geht: taucht ab
 */
export type Phase = 'nase' | 'da' | 'wartet' | 'haelt' | 'mampft' | 'saugt' | 'geht';

export interface Gast {
  nr: number;
  wer: Gastart;
  taste: Taste;
  phase: Phase;
  /** Zeit seit dem Auftauchen */
  alter: number;
  /** So lange dauert die Phase noch */
  rest: number;
  /** Wie lange er nach der Nase ganz herausschaut */
  bleibt: number;
  /** Nur für Gäste zum Halten: wie viel vom langen Blatt noch da ist, 1 bis 0 */
  blatt?: number;
  /** Hat schon Salat bekommen: Wer das Blatt nur neu festhält, kriegt nicht noch einmal Punkte */
  gefuettert?: boolean;
}

export type Ereignis =
  | { art: 'auftauchen'; gast: Gast }
  | { art: 'treffer'; gast: Gast; punkte: number; serie: number; zuZweit: boolean }
  | { art: 'daneben'; taste: Taste; richtig?: Taste; abzug: number }
  | { art: 'verpasst'; gast: Gast }
  | { art: 'gesaugt'; gast: Gast; abzug: number }
  | { art: 'haelt'; gast: Gast }
  | { art: 'losgelassen'; gast: Gast }
  | { art: 'aufgegessen'; gast: Gast; punkte: number }
  | { art: 'ende' };
