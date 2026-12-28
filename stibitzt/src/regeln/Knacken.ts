import knacken from '../../daten/arten/knacken.json';
import beute from '../../daten/beute.json';
import bilder from '../../daten/bilder.json';
import { Handweg } from './Handweg';
import { abstand, eines, inEllipse, mische, zwischen } from './rechnen';
import type { Griff, Ort, Umfeld } from './typen';

const K = knacken;

export type Behaelterart = 'dose' | 'lade';

export interface Behaelter extends Ort {
  nr: number;
  art: Behaelterart;
  klein: boolean;
  /** Maße des geschlossenen Behälters */
  b: number;
  h: number;
  /** Das Gemüse darin */
  bild: string;
  alter: number;
  /** Danach ist er weg */
  bleibt: number;
  /** So bald muss bei der Dose der zweite Klick kommen */
  takt: number;
}

/**
 * Beide Tasten: Ein Behälter taucht auf, die Dose geht mit einem Doppelklick auf, die Lade mit der rechten Taste.
 * Den Takt misst die Regel selbst über `schritt`, nicht der Browser.
 */
export class Knacken implements Griff {
  behaelter?: Behaelter;
  /** So lange ist der erste Klick auf die Dose her, fehlt ohne */
  private seitKlick?: number;
  private pause = K.ersterMs;
  private nr = 0;
  private weg?: Handweg;
  private readonly letzte: Behaelterart[] = [];
  /** Der gerade geöffnete Behälter, noch kurz an seinem Ort */
  private offen?: Behaelter;
  private seitAuf = 0;

  constructor(private readonly umfeld: Umfeld) {}

  /** Solange es gemütlich ist, zeigt eine kleine Maus, welche Taste dran ist. */
  get hilfe(): boolean {
    return this.umfeld.schwierigkeit <= K.hilfeBis;
  }

  bewege(von: Ort, nach: Ort): void {
    this.weg?.weiter(von, nach);
  }

  druecke(ort: Ort): void {
    const z = this.behaelter;
    if (z?.art !== 'dose' || !trifft(z, ort)) return this.daneben(ort);
    // `seitKlick` gibt es nur, solange der Takt noch läuft.
    if (this.seitKlick !== undefined) return this.oeffne(z, ort);
    this.seitKlick = 0;
    this.umfeld.melde({ art: 'los', ort });
  }

  drueckeRechts(ort: Ort): void {
    const z = this.behaelter;
    if (z?.art !== 'lade' || !trifft(z, ort)) return this.daneben(ort);
    this.oeffne(z, ort);
  }

  lasse(): void {}

  schritt(ms: number): void {
    if (this.offen && (this.seitAuf += ms) >= K.nachklickMs) this.offen = undefined;
    const z = this.behaelter;
    if (!z) {
      this.pause -= ms;
      if (this.pause <= 0) this.legeHin();
      return;
    }
    z.alter += ms;
    if (this.seitKlick !== undefined) {
      this.seitKlick += ms;
      if (this.seitKlick > z.takt) {
        this.seitKlick = undefined;
        this.umfeld.melde({ art: 'hinweis', ort: { x: z.x, y: z.y + K.hinweisTiefer }, text: 'schneller' });
      }
    }
    // Wer noch mitten im Doppelklick ist, darf ihn fertig machen.
    if (z.alter < z.bleibt || this.seitKlick !== undefined) return;
    this.raeumeWeg();
    this.umfeld.verpasst(z);
  }

  unterbrich(): void {
    this.behaelter = undefined;
    this.offen = undefined;
    this.seitKlick = undefined;
    this.pause = K.ersterMs;
  }

  /** Falsche Taste oder daneben. Ein begonnener Doppelklick ist damit auch dahin. */
  private daneben(ort: Ort): void {
    // Wer im Schwung noch einmal auf das gerade Geöffnete klickt, macht nichts falsch.
    if (this.offen && trifft(this.offen, ort)) return;
    this.seitKlick = undefined;
    this.umfeld.klirre(ort);
  }

  private oeffne(z: Behaelter, ort: Ort): void {
    this.raeumeWeg();
    this.offen = z;
    this.seitAuf = 0;
    this.umfeld.gelungen(z, z.alter, this.weg?.ruhe(ort) ?? 1);
  }

  private raeumeWeg(): void {
    this.behaelter = undefined;
    this.seitKlick = undefined;
    this.pause = K.pauseMs;
  }

  private legeHin(): void {
    const { schwierigkeit, zufall, zeiger } = this.umfeld;
    const art = this.suchAus();
    const klein = schwierigkeit >= K.kleinAb;
    const { links, rechts, oben, unten } = K.raum;
    const ort = { x: 0, y: 0 };
    // Es soll einen Weg zu fahren geben, nicht zufällig schon unter dem Zeiger liegen.
    do {
      ort.x = Math.round(zwischen(links, rechts, zufall));
      ort.y = Math.round(zwischen(oben, unten, zufall));
    } while (abstand(ort, zeiger) < K.abstandMin);
    this.behaelter = {
      ...ort,
      ...bilder[art].groessen[klein ? 1 : 0],
      nr: ++this.nr,
      art,
      klein,
      bild: eines(beute.knacken, zufall),
      alter: 0,
      bleibt: mische(K.bleibtMs, schwierigkeit),
      takt: mische(K.taktMs, schwierigkeit),
    };
    this.weg = new Handweg({ ...zeiger });
    this.umfeld.melde({ art: 'neu' });
  }

  /** Dose oder Lade, aber nie öfter als ein paar Mal hintereinander dasselbe. */
  private suchAus(): Behaelterart {
    let art: Behaelterart = this.umfeld.zufall() < 0.5 ? 'dose' : 'lade';
    const zuOft = this.letzte.length === K.gleichHoechstens && this.letzte.every((a) => a === art);
    if (zuOft) art = art === 'dose' ? 'lade' : 'dose';
    this.letzte.push(art);
    if (this.letzte.length > K.gleichHoechstens) this.letzte.shift();
    return art;
  }
}

/** Die Dose ist rund, die Lade eckig. Ein kleiner Rand zählt noch dazu. */
function trifft(z: Behaelter, ort: Ort): boolean {
  const [b, h] = [z.b + K.rand * 2, z.h + K.rand * 2];
  if (z.art === 'dose') return inEllipse(ort, z, b, h);
  return Math.abs(ort.x - z.x) <= b / 2 && Math.abs(ort.y - z.y) <= h / 2;
}
