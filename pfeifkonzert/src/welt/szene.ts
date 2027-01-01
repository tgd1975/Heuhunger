import type { Wer } from './typen';

/**
 * Szenen sind Generatoren: Sie liefern, worauf sie warten. Alles, was sofort passiert (Zustände, Posen,
 * Klänge, Merker), ruft die Szene dazwischen selber an der Welt auf.
 */
export type Anweisung =
  | { tu: 'sag'; wer: string; text: string; klein?: boolean; letzte?: boolean }
  | { tu: 'seite'; text: string }
  | { tu: 'warte'; s: number }
  | { tu: 'geh'; wer: Wer; x: number; tempo?: number }
  | { tu: 'schieb'; ding: string; x: number; s: number; zustaende: string[] }
  | { tu: 'hupf'; wer: Wer; x: number; y: number; s: number; bogen: number }
  | { tu: 'erwarte'; ton: number }
  | { tu: 'musikHalt' };

/** Was eine Anweisung zurückgibt: nur musikHalt sagt etwas, nämlich die Sekunden bis zur Stille. */
export type Szene = Generator<Anweisung, void, number>;

/** Eine Sprechblase im Gespräch: wartet, bis man weiterdrückt. Auf die `letzte` hin darf man gleich lospfeifen. */
export const sag = (wer: string, text: string, klein?: boolean, letzte?: boolean): Anweisung => ({ tu: 'sag', wer, text, klein, letzte });
/** Eine Seite aus dem Pfeifheft */
export const seite = (text: string): Anweisung => ({ tu: 'seite', text });
export const warte = (s: number): Anweisung => ({ tu: 'warte', s });
/** Eine Figur geht dorthin, auch an Grenzen vorbei. */
export const geh = (wer: Wer, x: number, tempo?: number): Anweisung => ({ tu: 'geh', wer, x, tempo });
/** Ein Ding wandert in s Sekunden an eine andere Stelle, mit wechselnden Zuständen. */
export const schieb = (ding: string, x: number, s: number, zustaende: string[] = []): Anweisung => ({ tu: 'schieb', ding, x, s, zustaende });
/** Eine Figur springt oder schwebt in s Sekunden dorthin, y ist die Fußlinie. Dort bleibt sie, bis sie geht. */
export const hupf = (wer: Wer, x: number, y: number, s: number, bogen = 16): Anweisung => ({ tu: 'hupf', wer, x, y, s, bogen });
/** Wartet auf genau diesen Ton (Pfeifkonzert): Der Klangstab leuchtet, andere Töne klingen nur. */
export const erwarte = (ton: number): Anweisung => ({ tu: 'erwarte', ton });
/** Die Musik hält vor der nächsten Antwort an. Liefert die Sekunden bis dahin. */
export const musikHalt = (): Anweisung => ({ tu: 'musikHalt' });

/**
 * Zeilen [Sprecher, Text] aus den Textdateien nacheinander als Gespräch. Nach der letzten darf man gleich lospfeifen,
 * außer es geht danach noch `weiter`. */
export function* gespraech(zeilen: string[][], weiter = false): Szene {
  for (const [i, [wer, text]] of zeilen.entries()) yield sag(wer, text, undefined, !weiter && i === zeilen.length - 1);
}
