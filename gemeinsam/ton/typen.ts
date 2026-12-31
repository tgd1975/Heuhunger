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
  instrumente: { melodie: string; begleitung: string; bass: string; klangstaebe?: string };
  melodie: string[];
  begleitung: string[];
  bass: string[];
  schlagwerk: string[];
  /** Vierte Stimme: nur C5 bis C6. Es klingt, was in der Uhr hängt. */
  klangstaebe?: string[];
}

/** Womit ein Stück anders läuft, als es geschrieben ist. Ohne Angabe bleibt alles wie in den Noten. */
export interface Zusaetze {
  /** Viertel pro Minute */
  tempo?: number;
  /** Stimmen, die schweigen: melodie, begleitung, bass, klangstaebe oder schlagwerk */
  ohne?: string[];
  /** Nur ein Durchgang, danach ist Ruhe. */
  einmal?: boolean;
  /**
   * Einstieg in Sechzehnteln ab Beginn, oder "halt": dort, wo haltMusikVorAntwort zuletzt
   * angehalten hat (sonst vor der ersten Antwort).
   */
  ab?: number | string;
  /** Nur die ersten so vielen Takte, die werden wiederholt. */
  bis?: number;
  /** Lautstärke, 1 = wie immer */
  laut?: number;
  /** Anderes Instrument für die Melodie */
  melodie?: string;
  /** Anderes Schlagwerk, so viele Takte wie das Stück */
  schlagwerk?: string[];
  /** Für Einträge aus den Daten, die den Namen des Stücks gleich dabeihaben. Wird hier nicht gelesen. */
  stueck?: string;
}
