import beute from '../../daten/beute.json';
import schleichen from '../../daten/arten/schleichen.json';
import { abstand, eines, schritte } from './rechnen';
import { Strecke } from './Strecke';
import type { Griff, Ort, Umfeld } from './typen';

const S = schleichen;
/** Am Anfang der Gasse steht hinten kein Glas, dort darf man wieder hinaus. */
const TUER = 10;

/** Genau fahren: durch die Gasse zwischen den Gläsern zum Gemüse, ohne anzustoßen. */
export class Schleichen implements Griff {
  strecke: Strecke;
  bild = '';
  /** So weit ist man schon gekommen, in Pixeln am Weg */
  s = 0;
  /** Ist die Maus gerade in der Gasse unterwegs? */
  aktiv = false;
  /** Zählt die Strecken, damit das Bild weiß, wann es neu aufdecken muss */
  nr = 1;
  private nachRechts = true;
  private pause = 0;
  private ms = 0;
  private schwankt = 0;
  private gemessen = 0;

  constructor(private readonly umfeld: Umfeld) {
    this.strecke = new Strecke((S.obenY + S.untenY) / 2, true, umfeld.schwierigkeit, umfeld.zufall);
    this.bild = eines(beute.schleichen, umfeld.zufall);
  }

  /** Hier geht es los oder nach einem Klirren weiter. */
  get marke(): Ort {
    return this.strecke.punkt(this.s);
  }

  bewege(von: Ort, nach: Ort): void {
    if (this.pause > 0) return;
    for (const ort of schritte(von, nach)) {
      if (!this.aktiv) this.steigEin(ort);
      else if (!this.schleiche(ort)) return;
    }
  }

  druecke(): void {}

  lasse(): void {}

  schritt(ms: number): void {
    if (this.pause > 0) {
      this.pause -= ms;
      // Wer am Ende der letzten Gasse stehen geblieben ist, ist gleich wieder dabei.
      if (this.pause <= 0) this.steigEin(this.umfeld.zeiger);
      return;
    }
    if (this.aktiv || this.s > 0) this.ms += ms;
  }

  unterbrich(): void {
    this.aktiv = false;
  }

  private steigEin(ort: Ort): void {
    if (abstand(ort, this.marke) > S.einstieg) return;
    this.aktiv = true;
    this.umfeld.melde({ art: 'los', ort: this.marke });
  }

  /** Ein kleines Stück weiter. Liefert, ob es in dieser Gasse weitergeht. */
  private schleiche(ort: Ort): boolean {
    const hier = this.strecke.naechster(ort, this.s);
    if (hier.abstand > this.strecke.halb) {
      this.aktiv = false;
      if (hier.s > TUER) this.umfeld.klirre(this.naechstesGlas(ort));
      return false;
    }
    this.s = Math.max(this.s, hier.s);
    this.schwankt += hier.abstand / this.strecke.halb;
    this.gemessen++;
    if (this.strecke.laenge - this.s > 3) return true;
    this.umfeld.gelungen(this.strecke.ende, this.ms, 1 - this.schwankt / this.gemessen);
    if (!this.umfeld.ausklingt) this.neueStrecke();
    return false;
  }

  private naechstesGlas(ort: Ort): Ort {
    return this.strecke.glaeser.reduce((a, b) => (abstand(b, ort) < abstand(a, ort) ? b : a));
  }

  /** Die nächste Gasse beginnt, wo die letzte aufgehört hat, und führt zurück. */
  private neueStrecke(): void {
    const { schwierigkeit, zufall } = this.umfeld;
    this.nachRechts = !this.nachRechts;
    this.strecke = new Strecke(this.strecke.ende.y, this.nachRechts, schwierigkeit, zufall);
    this.bild = eines(beute.schleichen, zufall);
    this.s = this.ms = this.schwankt = this.gemessen = 0;
    this.aktiv = false;
    this.pause = S.atemMs;
    this.nr++;
    this.umfeld.melde({ art: 'neu' });
  }
}
