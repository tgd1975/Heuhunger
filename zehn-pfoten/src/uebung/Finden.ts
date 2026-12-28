import werte from '../../daten/werte.json';
import { gelernt, lektion, zaehltGross, zeichenBis } from './lektionen';
import { merkeZeichen, stufe, UMSCHALT, waehleTaste, type Tastenwerte } from './tastenwerte';
import { gross, passt } from './zeichen';
import type { Zufall } from './zufall';

const W = werte.finden;

/**
 * Ein Buchstabe nach dem anderen. Wer eine Taste schon öfter gefunden hat,
 * bekommt den Hinweis später, nach Fehlern wieder früher.
 */
export class Finden {
  readonly anzahl: number;
  erledigt = 0;
  fehler = 0;
  gleich = 0;
  /** Das gesuchte Zeichen, so wie es erscheinen muss. */
  soll = '';
  private taste = '';
  private seit = 0;
  private daneben = 0;
  private readonly neu: readonly string[];
  private readonly alt: readonly string[];
  private readonly genau: boolean;
  private readonly sicher = new Map<string, number>();
  private readonly fehlt = new Map<string, number>();

  constructor(
    private readonly nr: number,
    private readonly tasten: Tastenwerte,
    private readonly zufall: Zufall,
    jetzt: number,
  ) {
    this.neu = lektion(nr).neu;
    this.alt = gelernt(nr - 1);
    this.genau = zaehltGross(nr);
    this.anzahl = Math.max(W.anzahl, this.neu.length * W.mindestensNeu);
    for (const t of this.neu) this.fehlt.set(t, W.mindestensNeu);
    this.naechstes(jetzt);
  }

  get fertig(): boolean {
    return this.erledigt >= this.anzahl;
  }

  /** So lange nach dem Erscheinen leuchtet die Taste auf. */
  get hinweisNach(): number {
    if (this.daneben >= W.fehlerBisHinweis) return 0;
    return W.hinweisMs[Math.min(this.sicherheit, W.hinweisMs.length - 1)];
  }

  zeigtHinweis(jetzt: number): boolean {
    return !this.fertig && jetzt - this.seit >= this.hinweisNach;
  }

  tippe(z: string, jetzt: number): 'richtig' | 'falsch' | 'fertig' | 'egal' {
    if (this.fertig || (z === ' ' && this.soll !== ' ')) return 'egal';
    if (!passt(this.soll, z, this.genau)) {
      this.fehler += 1;
      this.daneben += 1;
      return 'falsch';
    }
    const gewartet = jetzt - this.seit;
    const ms = this.zeigtHinweis(jetzt) ? Math.max(gewartet, werte.tasten.mitHinweisMs) : gewartet;
    merkeZeichen(this.tasten, this.soll, ms, this.daneben > 0, this.genau);
    this.sicher.set(this.taste, Math.max(0, this.sicherheit + (this.daneben ? -1 : 1)));
    if (!this.daneben) this.gleich += 1;
    this.erledigt += 1;
    if (this.fertig) return 'fertig';
    this.naechstes(jetzt);
    return 'richtig';
  }

  private get sicherheit(): number {
    return this.sicher.get(this.taste) ?? { frei: 0, kennt: 1, gut: 3 }[stufe(this.tasten[this.taste])];
  }

  private naechstes(jetzt: number): void {
    this.taste = this.waehle();
    const rest = this.fehlt.get(this.taste) ?? 0;
    if (rest > 0) this.fehlt.set(this.taste, rest - 1);
    this.soll = this.taste === UMSCHALT ? this.grossbuchstabe() : this.genau ? this.taste : gross(this.taste);
    this.seit = jetzt;
    this.daneben = 0;
  }

  private waehle(): string {
    // Zuerst jede neue Taste zweimal, damit man sie überhaupt kennenlernt.
    if (this.erledigt < this.neu.length * 2) return this.neu[this.erledigt % this.neu.length];
    const offen = this.neu.filter((t) => (this.fehlt.get(t) ?? 0) > 0);
    const nochNoetig = offen.reduce((s, t) => s + (this.fehlt.get(t) ?? 0), 0);
    if (nochNoetig >= this.anzahl - this.erledigt) return waehleTaste(offen, this.tasten, this.zufall, this.taste);
    const nimmNeu = !this.alt.length || this.zufall() < W.anteilNeu;
    return waehleTaste(nimmNeu ? this.neu : this.alt, this.tasten, this.zufall, this.taste);
  }

  private grossbuchstabe(): string {
    const buchstaben = zeichenBis(this.nr).filter((z) => gross(z) !== z);
    return gross(waehleTaste(buchstaben, this.tasten, this.zufall));
  }
}
