import werte from '../../daten/werte.json';
import { merkeZeichen, type Tastenwerte } from './tastenwerte';
import { gross, passt } from './zeichen';

export type Antwort = 'richtig' | 'falsch' | 'fertig' | 'egal';

/**
 * Ein Text, der Zeichen für Zeichen getippt wird. Falsches löscht nichts, der Buchstabe wartet.
 * Die Zeit läuft ab dem Anzeigen, lange Pausen zählen nur bis zu einer Grenze.
 */
export class Tippzeile {
  stelle = 0;
  fehler = 0;
  /** Anschläge, die gleich beim ersten Mal gestimmt haben. */
  gleich = 0;
  dauer = 0;
  private daneben = false;
  private zuletzt: number;

  constructor(
    readonly text: string,
    private readonly genau: boolean,
    private readonly tasten: Tastenwerte,
    beginn: number,
    stelle = 0,
  ) {
    this.zuletzt = beginn;
    this.stelle = stelle;
  }

  get soll(): string | undefined {
    return this.text[this.stelle];
  }

  /** So steht der Text da. Solange Groß und Klein nicht zählen, groß wie auf den Tasten: Sonst greift man zur Umschalttaste. */
  get anzeige(): string {
    return this.genau ? this.text : [...this.text].map(gross).join('');
  }

  get fertig(): boolean {
    return this.stelle >= this.text.length;
  }

  tippe(z: string, jetzt: number): Antwort {
    const soll = this.soll;
    if (soll === undefined) return 'egal';
    // Viele drücken nach einem Wort die Leertaste. Das ist kein Fehler.
    if (z === ' ' && soll !== ' ' && (this.stelle === 0 || this.text[this.stelle - 1] === ' ')) return 'egal';
    if (!passt(soll, z, this.genau)) {
      this.fehler += 1;
      this.daneben = true;
      return 'falsch';
    }
    const ms = Math.min(werte.tasten.pauseMs, jetzt - this.zuletzt);
    this.dauer += ms;
    this.zuletzt = jetzt;
    merkeZeichen(this.tasten, soll, ms, this.daneben, this.genau);
    if (!this.daneben) this.gleich += 1;
    this.daneben = false;
    this.stelle += 1;
    return this.fertig ? 'fertig' : 'richtig';
  }
}
