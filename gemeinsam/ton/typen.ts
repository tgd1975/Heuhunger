export interface Filter {
  /** lowpass, highpass oder bandpass */
  art: string;
  /** Stützpunkte in Hz, gleichmäßig über die Dauer verteilt. */
  hoehe: number[];
  guete?: number;
}

/** Eine Klangschicht: Oszillator oder Rauschen mit Hüllkurve. Zeiten in Sekunden. */
export interface Schicht {
  /** sine, triangle, square, sawtooth, puls25, puls12 oder rauschen */
  form: string;
  laut: number;
  dauer: number;
  start?: number;
  /** Stützpunkte in Hz, gleichmäßig über die Dauer verteilt. */
  tonhoehe?: number[];
  /** Anstieg bis zur vollen Lautstärke. */
  an?: number;
  /** Anteil der Dauer (0 bis 1), bevor der Klang abklingt. */
  halten?: number;
  filter?: Filter;
  /** Tonhöhenzittern: Tempo in Hz, Tiefe in Cent. */
  zittern?: { tempo: number; tiefe: number };
  mal?: { anzahl: number; abstand: number };
}

export interface Klang {
  laut: number;
  /** Zufällige Abweichung der Tonhöhe, 0.05 = bis zu 5 %. */
  streuung?: number;
  /** So viele Sekunden muss dasselbe Geräusch mindestens Pause haben. */
  abstand?: number;
  schichten: Schicht[];
}

export interface Instrument {
  form: string;
  laut: number;
  an: number;
  halten: number;
  /** Längste Klangdauer in Sekunden, für gezupfte Töne. */
  hoechstens?: number;
  zittern?: { tempo: number; tiefe: number };
}

/** Jede Stimme: ein Text pro Takt, darin "Note:Länge" mit Längen in Sechzehnteln. */
export interface Stueck {
  /** Viertel pro Minute */
  tempo: number;
  /** Sechzehntel pro Takt */
  takt: number;
  akkorde: string[];
  instrumente: { melodie: string; begleitung: string; bass: string };
  melodie: string[];
  begleitung: string[];
  bass: string[];
  schlagwerk: string[];
}
