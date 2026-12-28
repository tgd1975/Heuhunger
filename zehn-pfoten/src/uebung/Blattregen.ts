import werte from '../../daten/werte.json';
import { Tippzeile } from './Tippzeile';
import type { Tastenwerte } from './tastenwerte';
import { klein, passt } from './zeichen';
import type { Zufall } from './zufall';

const { bahnen: BAHNEN, punkte: PUNKTE } = werte.regen;

export interface Blatt {
  nr: number;
  wort: string;
  bahn: number;
  /** 0 oben, 1 am Boden */
  weg: number;
  zeile: Tippzeile;
}

export type Regenereignis =
  | { art: 'blatt' | 'landet'; blatt: Blatt }
  | { art: 'gefangen'; blatt: Blatt; punkte: number };

/**
 * Salatblätter mit Wörtern. Gefangenes bringt mehr, Gelandetes frisst Muffin. Wort, Tempo und Ende regeln die Spielarten.
 * Die Wörter stehen immer groß da, die Umschalttaste braucht man nie.
 */
export abstract class Blattregen {
  readonly blaetter: Blatt[] = [];
  ziel?: Blatt;
  punkte = 0;
  gefangen = 0;
  gefressen = 0;
  zeichen = 0;
  gleich = 0;
  ms = 0;
  protected gefallen = 0;
  private letzte = -1;

  /**
   * @param fallzeit So viele Millisekunden braucht ein Blatt bis zum Boden.
   * @param abstand So weit muss das letzte Blatt gefallen sein, bis das nächste kommt.
   */
  constructor(
    protected readonly tasten: Tastenwerte,
    protected readonly zufall: Zufall,
    public fallzeit: number,
    private readonly abstand: number,
  ) {}

  abstract get fertig(): boolean;
  /** Fortschritt von 0 bis 1. */
  abstract get anteil(): number;
  protected abstract get kommtNoch(): boolean;
  protected abstract waehleWort(): string;
  protected beiBlatt(): void {}
  protected beiFang(): void {}
  protected beiLandung(): void {}

  aktualisiere(ms: number): Regenereignis[] {
    const ereignisse: Regenereignis[] = [];
    for (const b of this.blaetter) b.weg += ms / this.fallzeit;
    for (const b of this.blaetter.filter((x) => x.weg >= 1)) {
      this.entferne(b);
      this.gefressen += 1;
      this.punkte += PUNKTE.gefressen;
      this.beiLandung();
      ereignisse.push({ art: 'landet', blatt: b });
    }
    if (this.kommtNoch && this.blaetter.every((b) => b.weg >= this.abstand)) {
      ereignisse.push({ art: 'blatt', blatt: this.neuesBlatt() });
    }
    return ereignisse;
  }

  /** Der erste Buchstabe sucht das Blatt aus, das unterste zuerst. */
  tippe(z: string, jetzt: number): { antwort: 'richtig' | 'falsch' | 'egal'; ereignis?: Regenereignis } {
    if (!this.ziel) {
      if (z === ' ') return { antwort: 'egal' };
      this.ziel = this.blaetter
        .filter((b) => b.zeile.soll !== undefined && passt(b.zeile.soll, z, false))
        .sort((a, b) => b.weg - a.weg)[0];
      if (!this.ziel) return { antwort: this.blaetter.length ? 'falsch' : 'egal' };
      if (this.ziel.zeile.stelle === 0) this.ziel.zeile = new Tippzeile(this.ziel.wort, false, this.tasten, jetzt - this.schnitt());
    }
    const blatt = this.ziel;
    const antwort = blatt.zeile.tippe(z, jetzt);
    if (antwort !== 'fertig') return { antwort };
    this.entferne(blatt);
    const punkte = blatt.wort.length * PUNKTE.jeZeichen + (blatt.zeile.fehler ? 0 : PUNKTE.fehlerfrei) + fruehbonus(blatt.weg);
    this.punkte += punkte;
    this.gefangen += 1;
    this.zeichen += blatt.wort.length;
    this.gleich += blatt.zeile.gleich;
    this.ms += blatt.zeile.dauer;
    this.beiFang();
    return { antwort: 'richtig', ereignis: { art: 'gefangen', blatt, punkte } };
  }

  /** Lässt das angefangene Blatt los, damit man ein anderes nehmen kann. */
  lassLos(): void {
    this.ziel = undefined;
  }

  /** Der erste Anschlag eines Blattes hat keine eigene Zeit, er bekommt eine unauffällige. */
  private schnitt(): number {
    return werte.tasten.gewicht.langsamAbMs;
  }

  private entferne(b: Blatt): void {
    this.blaetter.splice(this.blaetter.indexOf(b), 1);
    if (this.ziel === b) this.ziel = undefined;
  }

  private neuesBlatt(): Blatt {
    const wort = this.waehleWort();
    const bahnen = [...Array(BAHNEN).keys()].filter((b) => b !== this.letzte);
    const bahn = bahnen[Math.floor(this.zufall() * bahnen.length)];
    this.letzte = bahn;
    const blatt: Blatt = { nr: this.gefallen, wort, bahn, weg: 0, zeile: new Tippzeile(wort, false, this.tasten, 0) };
    this.gefallen += 1;
    this.blaetter.push(blatt);
    this.beiBlatt();
    return blatt;
  }

  /** Beginnt schon ein Blatt in der Luft mit demselben Buchstaben? */
  protected istBelegt(wort: string): boolean {
    return this.blaetter.some((b) => klein(b.wort[0]) === klein(wort[0]));
  }
}

/** Ganz oben gibt es den vollen Bonus, am Boden keinen. */
function fruehbonus(weg: number): number {
  return Math.round(PUNKTE.frueh * (1 - weg));
}
