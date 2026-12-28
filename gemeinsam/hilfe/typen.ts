/** Ein Abschnitt der Hilfe: Überschrift, dann Text, Punkte oder eine Tabelle mit Tasten. */
export interface Hilfeabschnitt {
  titel: string;
  text?: string[];
  punkte?: string[];
  /** Überschriften der Spalten, wenn es mehr als Taste und Wirkung gibt. */
  spalten?: string[];
  /** Je Zeile zuerst, was passiert, dann die Tasten dafür. */
  tasten?: string[][];
}

export interface Hilfetext {
  titel: string;
  einleitung: string;
  abschnitte: Hilfeabschnitt[];
}
