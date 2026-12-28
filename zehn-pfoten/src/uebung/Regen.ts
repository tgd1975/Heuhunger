import werte from '../../daten/werte.json';
import { zaehltGross } from './lektionen';
import { Tippzeile } from './Tippzeile';
import type { Tastenwerte } from './tastenwerte';
import { vorrat, waehleEintraege } from './Woerter';
import { klein, passt } from './zeichen';
import type { Zufall } from './zufall';

const W = werte.regen;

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
 * Salatblätter mit Wörtern. Gefangenes bringt mehr, Gelandetes frisst Muffin, verloren geht nichts.
 * Wer fängt, bekommt es ein wenig schneller, wer nicht nachkommt, langsamer.
 */
export class Regen {
  readonly blaetter: Blatt[] = [];
  ziel?: Blatt;
  punkte = 0;
  gefangen = 0;
  gefressen = 0;
  zeichen = 0;
  gleich = 0;
  ms = 0;
  private gefallen = 0;
  private letzte = -1;
  private readonly genau: boolean;
  private offen: string[] = [];

  /** @param fallzeit Startwert in Millisekunden, meist vom letzten Mal. */
  constructor(
    private readonly nr: number,
    private readonly tasten: Tastenwerte,
    private readonly zufall: Zufall,
    public fallzeit: number = W.fallzeitMs,
  ) {
    this.genau = zaehltGross(nr);
    this.fallzeit = begrenzt(fallzeit);
  }

  get anzahl(): number {
    return W.blaetter;
  }

  get fertig(): boolean {
    return this.gefallen >= W.blaetter && !this.blaetter.length;
  }

  aktualisiere(ms: number): Regenereignis[] {
    const ereignisse: Regenereignis[] = [];
    for (const b of this.blaetter) b.weg += ms / this.fallzeit;
    for (const b of this.blaetter.filter((x) => x.weg >= 1)) {
      this.entferne(b);
      this.gefressen += 1;
      this.punkte += W.punkte.gefressen;
      this.fallzeit = begrenzt(this.fallzeit * W.gelandet);
      ereignisse.push({ art: 'landet', blatt: b });
    }
    if (this.gefallen < W.blaetter && this.blaetter.every((b) => b.weg >= W.abstand)) {
      ereignisse.push({ art: 'blatt', blatt: this.neuesBlatt() });
    }
    return ereignisse;
  }

  /** Der erste Buchstabe sucht das Blatt aus, das unterste zuerst. */
  tippe(z: string, jetzt: number): { antwort: 'richtig' | 'falsch' | 'egal'; ereignis?: Regenereignis } {
    if (!this.ziel) {
      if (z === ' ') return { antwort: 'egal' };
      this.ziel = this.blaetter
        .filter((b) => b.zeile.soll !== undefined && passt(b.zeile.soll, z, this.genau))
        .sort((a, b) => b.weg - a.weg)[0];
      if (!this.ziel) return { antwort: this.blaetter.length ? 'falsch' : 'egal' };
      if (this.ziel.zeile.stelle === 0) this.ziel.zeile = new Tippzeile(this.ziel.wort, this.genau, this.tasten, jetzt - this.schnitt());
    }
    const blatt = this.ziel;
    const antwort = blatt.zeile.tippe(z, jetzt);
    if (antwort !== 'fertig') return { antwort };
    this.entferne(blatt);
    const punkte = blatt.wort.length * W.punkte.jeZeichen + (blatt.zeile.fehler ? 0 : W.punkte.fehlerfrei) + fruehbonus(blatt.weg);
    this.punkte += punkte;
    this.gefangen += 1;
    this.zeichen += blatt.wort.length;
    this.gleich += blatt.zeile.gleich;
    this.ms += blatt.zeile.dauer;
    this.fallzeit = begrenzt(this.fallzeit * W.gefangen);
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
    const bahnen = [...Array(W.bahnen).keys()].filter((b) => b !== this.letzte);
    const bahn = bahnen[Math.floor(this.zufall() * bahnen.length)];
    this.letzte = bahn;
    const blatt: Blatt = { nr: this.gefallen, wort, bahn, weg: 0, zeile: new Tippzeile(wort, this.genau, this.tasten, 0) };
    this.gefallen += 1;
    this.blaetter.push(blatt);
    return blatt;
  }

  /** Nie zwei Blätter mit demselben Anfangsbuchstaben, solange es anders geht. */
  private waehleWort(): string {
    const zuLang = vorrat(this.nr).map((e) => e.text).filter((t) => t.length > W.hoechstensZeichen || t.includes(' '));
    if (!this.offen.length) {
      this.offen = waehleEintraege(this.nr, W.blaetter, this.tasten, this.zufall, zuLang).map((e) => e.text);
    }
    const anfang = (w: string): string => klein(w[0]);
    const i = this.offen.findIndex((w) => !this.blaetter.some((b) => anfang(b.wort) === anfang(w)));
    return this.offen.splice(Math.max(0, i), 1)[0];
  }
}

/** Ganz oben gibt es den vollen Bonus, am Boden keinen. */
function fruehbonus(weg: number): number {
  return Math.round(W.punkte.frueh * (1 - weg));
}

function begrenzt(ms: number): number {
  return Math.min(W.laengstens, Math.max(W.kuerzestens, ms));
}
