import type texte from '../../daten/texte.json';

export interface Ort {
  x: number;
  y: number;
}
/** Eine Kennung aus daten/griffe.json */
export type Griffart = 'schnappen' | 'schleichen' | 'tragen' | 'leuchten' | 'knacken' | 'kurbeln';
/** Was man im Menü aussuchen kann: eine Spielart allein oder der große Coup mit allen durcheinander */
export type Rundenart = Griffart | 'coup';
/** Liefert Zahlen von 0 bis unter 1. Im Spiel Math.random, im Test ein wiederholbarer Würfel. */
export type Zufall = () => number;

/** Ein Stück Gemüse mit den Maßen seines Bildes. */
export interface Beute {
  bild: string;
  b: number;
  h: number;
}

/** Die Kennung eines einzeiligen Textes aus daten/texte.json */
export type Hinweis = { [K in keyof typeof texte]: (typeof texte)[K] extends string ? K : never }[keyof typeof texte];

export type Ereignis =
  | { art: 'neu' }
  | { art: 'gelungen'; ort: Ort; punkte: number; serie: number }
  | { art: 'verpasst'; ort: Ort }
  | { art: 'klirr'; ort: Ort; laerm: number }
  | { art: 'fiept'; ort: Ort; wer: string; laerm: number }
  | { art: 'los'; ort: Ort }
  | { art: 'genommen'; ort: Ort }
  /** Ein Irrtum über die Bedienung: kein Lärm, aber ein Wort dazu */
  | { art: 'hinweis'; ort: Ort; text: Hinweis }
  | { art: 'mag_nicht'; ort: Ort; wer: string }
  /** Im großen Coup: ab jetzt ist eine andere Spielart dran */
  | { art: 'wechsel'; spielart: Griffart }
  | { art: 'licht_an' }
  | { art: 'licht_aus' }
  | { art: 'ende' };

/** Was die Runde einem Griff gibt und von ihm hört. */
export interface Umfeld {
  /** 0 gemütlich bis 1 knifflig */
  readonly schwierigkeit: number;
  readonly zufall: Zufall;
  readonly zeiger: Ort;
  /** Im Coup, gleich nach dem letzten Stück vor dem Wechsel: Jetzt wird nichts Neues mehr hingelegt */
  readonly ausklingt: boolean;
  /** `ruhe`: 0 zittrig bis 1 ruhig */
  gelungen(ort: Ort, ms: number, ruhe: number): void;
  verpasst(ort: Ort): void;
  klirre(ort: Ort): void;
  /** Wem es zu lange dauert, der macht auch Lärm. Ob es auch als Fehlversuch zählt, steht bei der Spielart */
  fiepe(ort: Ort, wer: string): void;
  melde(e: Ereignis): void;
}

/**
 * Eine Art, mit der Maus umzugehen. Bekommt nur Zeigerbewegung, Tasten, Rad und Zeit.
 * `druecke` und `lasse` sind die linke Taste. Was eine Spielart nicht braucht, lässt sie weg: Dann passiert nichts.
 */
export interface Griff {
  bewege(von: Ort, nach: Ort): void;
  druecke(ort: Ort): void;
  lasse(ort: Ort): void;
  drueckeRechts?(ort: Ort): void;
  /** Rad in Rasten, auch Bruchteile. Größer als 0 heißt zu sich, also hinunter */
  drehe?(rasten: number): void;
  schritt(ms: number): void;
  /** Licht an oder Pause: Was gerade läuft, wird abgebrochen und kostet nichts. */
  unterbrich(): void;
}
