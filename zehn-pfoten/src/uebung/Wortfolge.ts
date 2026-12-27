import { Tippzeile, type Antwort } from './Tippzeile';
import type { Tastenwerte } from './tastenwerte';
import { merkeWort, wortzeit, type Wortzeit, type Wortzeiten } from './wortzeiten';

export interface Eintrag {
  text: string;
  /** Übersetzung eines Lauts. */
  heisst?: string;
  /** Buchstabenfolge, die hervorgehoben wird. */
  folge?: string;
  /** Eine reine Folge ist kein Wort und bekommt keine Zeit. */
  nurFolge?: boolean;
}

export interface Wortergebnis {
  eintrag: Eintrag;
  ms: number;
  vorher?: Wortzeit;
  rekord: boolean;
}

/** Tippt eine Liste von Wörtern der Reihe nach durch und merkt sich die Zeiten. */
export class Wortfolge {
  nr = 0;
  zeile: Tippzeile;
  letztes?: Wortergebnis;
  private readonly fertige: Tippzeile[] = [];

  constructor(
    readonly eintraege: Eintrag[],
    readonly genau: boolean,
    private readonly tasten: Tastenwerte,
    private readonly zeiten: Wortzeiten,
    jetzt: number,
  ) {
    this.zeile = this.neueZeile(jetzt);
  }

  get eintrag(): Eintrag | undefined {
    return this.eintraege[this.nr];
  }

  get fertig(): boolean {
    return this.nr >= this.eintraege.length;
  }

  tippe(z: string, jetzt: number): Antwort {
    const eintrag = this.eintrag;
    if (!eintrag) return 'egal';
    const antwort = this.zeile.tippe(z, jetzt);
    if (antwort !== 'fertig') return antwort;
    const ms = Math.round(this.zeile.dauer);
    const alt = wortzeit(this.zeiten, eintrag.text, this.genau);
    const vorher = alt && { ...alt };
    const rekord = !eintrag.nurFolge && merkeWort(this.zeiten, eintrag.text, this.genau, ms);
    this.letztes = { eintrag, ms, vorher: eintrag.nurFolge ? undefined : vorher, rekord };
    this.fertige.push(this.zeile);
    this.nr += 1;
    this.beiFertig(eintrag);
    if (!this.fertig) this.zeile = this.neueZeile(jetzt);
    return 'fertig';
  }

  /** Nach einer kleinen Pause zwischen zwei Wörtern beginnt die Zeit neu. */
  beginneNeu(jetzt: number): void {
    if (!this.fertig && this.zeile.stelle === 0) this.zeile = this.neueZeile(jetzt);
  }

  get woerter(): string[] {
    return this.eintraege.filter((e) => !e.nurFolge).map((e) => e.text);
  }

  get bilanz(): { zeichen: number; gleich: number; ms: number } {
    const summe = (f: (t: Tippzeile) => number): number => this.fertige.reduce((s, t) => s + f(t), 0);
    return { zeichen: summe((t) => t.text.length), gleich: summe((t) => t.gleich), ms: summe((t) => t.dauer) };
  }

  /** Hier darf eine Übung noch Einträge anhängen. */
  protected beiFertig(_eintrag: Eintrag): void {}

  private neueZeile(jetzt: number): Tippzeile {
    return new Tippzeile(this.eintraege[this.nr]?.text ?? '', this.genau, this.tasten, jetzt);
  }
}

/** Anschläge pro Minute. */
export function tempo(zeichen: number, ms: number): number {
  return ms > 0 ? Math.round((zeichen * 60000) / ms) : 0;
}
