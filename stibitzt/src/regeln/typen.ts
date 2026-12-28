export interface Ort {
  x: number;
  y: number;
}
/** Eine Kennung aus daten/griffe.json */
export type Griffart = 'schnappen' | 'schleichen' | 'tragen';
/** Liefert Zahlen von 0 bis unter 1. Im Spiel Math.random, im Test ein wiederholbarer Würfel. */
export type Zufall = () => number;

/** Ein Stück Gemüse mit den Maßen seines Bildes. */
export interface Beute {
  bild: string;
  b: number;
  h: number;
}

export type Ereignis =
  | { art: 'neu' }
  | { art: 'gelungen'; ort: Ort; punkte: number; serie: number }
  | { art: 'verpasst'; ort: Ort }
  | { art: 'klirr'; ort: Ort; laerm: number }
  | { art: 'fiept'; ort: Ort; wer: string; laerm: number }
  | { art: 'los'; ort: Ort }
  | { art: 'genommen'; ort: Ort }
  | { art: 'nur_getippt'; ort: Ort }
  | { art: 'mag_nicht'; ort: Ort; wer: string }
  | { art: 'licht_an' }
  | { art: 'licht_aus' }
  | { art: 'ende' };

/** Was die Runde einem Griff gibt und von ihm hört. */
export interface Umfeld {
  /** 0 gemütlich bis 1 knifflig */
  readonly schwierigkeit: number;
  readonly zufall: Zufall;
  readonly zeiger: Ort;
  /** `ruhe`: 0 zittrig bis 1 ruhig */
  gelungen(ort: Ort, ms: number, ruhe: number): void;
  verpasst(ort: Ort): void;
  klirre(ort: Ort): void;
  /** Wem es zu lange dauert, der macht auch Lärm */
  fiepe(ort: Ort, wer: string): void;
  melde(e: Ereignis): void;
}

/** Eine Art, mit der Maus umzugehen. Bekommt nur Zeigerbewegung, Taste und Zeit. */
export interface Griff {
  bewege(von: Ort, nach: Ort): void;
  druecke(ort: Ort): void;
  lasse(ort: Ort): void;
  schritt(ms: number): void;
  /** Licht an oder Pause: Was gerade läuft, wird abgebrochen und kostet nichts. */
  unterbrich(): void;
}
