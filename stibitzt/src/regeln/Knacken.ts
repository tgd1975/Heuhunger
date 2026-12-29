import knacken from '../../daten/arten/knacken.json';
import beute from '../../daten/beute.json';
import bilder from '../../daten/bilder.json';
import { Handweg } from './Handweg';
import { abstand, eines, inEllipse, mische, zwischen } from './rechnen';
import type { Griff, Ort, Umfeld } from './typen';

type Taste = 'links' | 'rechts';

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
  /** Der Behälter, der eben noch da war: gerade aufgegangen oder entwischt */
  private geradeWeg?: Behaelter;
  private seitWeg = 0;
  /** Der letzte Fehlklick, solange noch die zweite Hälfte eines Doppelklicks nachkommen kann */
  private fehlklick?: { taste: Taste; ort: Ort; restMs: number };

  constructor(private readonly umfeld: Umfeld) {}

  /** Solange es gemütlich ist, zeigt eine kleine Maus, welche Taste dran ist. */
  get hilfe(): boolean {
    return this.umfeld.schwierigkeit <= K.hilfeBis;
  }

  /** Der erste Klick auf die Dose sitzt, der zweite darf noch kommen. */
  get begonnen(): boolean {
    return this.seitKlick !== undefined;
  }

  bewege(von: Ort, nach: Ort): void {
    this.weg?.weiter(von, nach);
  }

  druecke(ort: Ort): void {
    const z = this.behaelter;
    if (z?.art !== 'dose' || !trifft(z, ort)) return this.daneben(ort, 'links');
    this.fehlklick = undefined;
    // `seitKlick` gibt es nur, solange der Takt noch läuft.
    if (this.seitKlick !== undefined) return this.oeffne(z, ort);
    this.seitKlick = 0;
    this.umfeld.melde({ art: 'los', ort });
  }

  drueckeRechts(ort: Ort): void {
    const z = this.behaelter;
    if (z?.art !== 'lade' || !trifft(z, ort)) return this.daneben(ort, 'rechts');
    this.oeffne(z, ort);
  }

  lasse(): void {}

  schritt(ms: number): void {
    if (this.geradeWeg && (this.seitWeg += ms) >= K.nachklickMs) this.geradeWeg = undefined;
    if (this.fehlklick && (this.fehlklick.restMs -= ms) <= 0) this.fehlklick = undefined;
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
    this.raeumeWeg(z);
    this.umfeld.verpasst(z);
  }

  unterbrich(): void {
    this.behaelter = undefined;
    this.geradeWeg = undefined;
    this.fehlklick = undefined;
    this.seitKlick = undefined;
    this.pause = K.ersterMs;
  }

  /** Falsche Taste oder daneben. Ein begonnener Doppelklick ist damit auch dahin. */
  private daneben(ort: Ort, taste: Taste): void {
    // Wer im Schwung noch einmal dorthin klickt oder einen Augenblick zu spät kommt, macht nichts falsch.
    if (this.geradeWeg && trifft(this.geradeWeg, ort)) return;
    const f = this.fehlklick;
    this.fehlklick = undefined;
    // Ein Doppelklick am falschen Ort ist ein Irrtum und nicht zwei.
    if (f?.taste === taste && abstand(f.ort, ort) <= K.doppelPixel) return;
    this.fehlklick = { taste, ort, restMs: mische(K.taktMs, this.umfeld.schwierigkeit) };
    this.seitKlick = undefined;
    this.umfeld.klirre(ort);
  }

  private oeffne(z: Behaelter, ort: Ort): void {
    this.raeumeWeg(z);
    this.umfeld.gelungen(z, z.alter, this.weg?.ruhe(ort) ?? 1);
  }

  private raeumeWeg(z: Behaelter): void {
    this.behaelter = undefined;
    this.geradeWeg = z;
    this.seitWeg = 0;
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
