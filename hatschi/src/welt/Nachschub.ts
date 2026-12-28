import type { Blase } from './blasen/Blase';
import type { Ort } from './Karte';
import type { Auftritt, Blasensorte } from './typen';
import type { Welt } from './Welt';
import { BREIT, FELD, HOCH, WERTE } from './werte';

const B = WERTE.buchstaben;

const mitte = ({ spalte, zeile }: Auftritt): Ort => ({ x: (spalte + 0.5) * FELD, y: (zeile + 0.5) * FELD });

/** Alles, was mit der Zeit von selbst auftaucht: besondere Blasen, Fundstücke, Buchstaben und notfalls Hilfe. */
export class Nachschub {
  /** Schritte, seit zuletzt etwas gelungen ist */
  ohneFortschritt = 0;
  private readonly besucher: { sorte: Blasensorte; ort: Ort; alle: number; wann: number; blase?: Blase }[];
  private readonly fundstuecke;
  private buchstabe?: Blase;
  private naechsterBuchstabe: number = B.ab;
  private hilfe?: Blase;

  constructor(private readonly welt: Welt) {
    const { besucher = [], fundstuecke = [] } = welt.karte.daten;
    this.besucher = besucher.map((b) => ({ sorte: b.sorte, ort: mitte(b), alle: b.alle, wann: b.ab }));
    this.fundstuecke = [...fundstuecke];
  }

  schritt(): void {
    const { welt } = this;
    if (welt.ablauf.phase !== 'spielt' || welt.karte.daten.bonus) return;
    for (const b of this.besucher) {
      if (b.blase && !b.blase.weg) continue;
      if (b.blase) {
        b.blase = undefined;
        b.wann = welt.zeit + b.alle;
      }
      if (welt.zeit >= b.wann) b.blase = welt.bad.besuch(b.sorte, this.vonDraussen(b.ort), b.ort);
    }
    for (const f of [...this.fundstuecke]) {
      if (welt.zeit < f.ab) continue;
      this.fundstuecke.splice(this.fundstuecke.indexOf(f), 1);
      welt.beute.legeFundstueck(f.was, { x: (f.spalte + 0.5) * FELD, y: (f.zeile + 1) * FELD });
    }
    if (welt.karte.daten.buchstaben) this.bringeBuchstaben();
    this.hilf();
  }

  /** Eine große Kette lockt den nächsten Buchstaben gleich an. */
  belohne(gegner: number): void {
    if (gegner >= B.abKette) this.naechsterBuchstabe = Math.min(this.naechsterBuchstabe, this.welt.zeit);
  }

  private bringeBuchstaben(): void {
    const { welt } = this;
    const fehlt = [...B.wort].find((z) => !welt.buchstaben.has(z));
    if (this.buchstabe?.weg) {
      this.buchstabe = undefined;
      this.naechsterBuchstabe = welt.zeit + B.alle;
    }
    if (!fehlt || this.buchstabe || welt.zeit < this.naechsterBuchstabe) return;
    // Von unten herein, dann mit der Strömung
    const x = FELD * 4 + welt.zufall() * (BREIT - FELD * 8);
    this.buchstabe = welt.bad.besuch('buchstabe', { x, y: HOCH - FELD * 2 }, undefined, fehlt);
  }

  /** Geht lange nichts weiter, schwebt Hilfe zur nächsten Figur. */
  private hilf(): void {
    const { welt } = this;
    if (this.hilfe && !this.hilfe.weg) return;
    if (this.hilfe) this.ohneFortschritt = 0;
    this.hilfe = undefined;
    if (++this.ohneFortschritt < WERTE.ablauf.hilfeNach) return;
    const f = welt.figuren.find((x) => x.spielt);
    if (!f) return;
    const ort = { x: Math.min(BREIT - 30, Math.max(30, f.x + (f.x < BREIT / 2 ? 26 : -26))), y: Math.max(FELD * 4, f.y - 26) };
    this.hilfe = welt.bad.besuch('hilfe', this.vonDraussen(ort), ort);
  }

  /** Vom näheren Rand herein */
  private vonDraussen(ort: Ort): Ort {
    return { x: ort.x < BREIT / 2 ? FELD * 2 : BREIT - FELD * 2, y: ort.y };
  }
}
