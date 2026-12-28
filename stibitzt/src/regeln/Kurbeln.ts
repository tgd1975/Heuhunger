import kurbeln from '../../daten/arten/kurbeln.json';
import beute from '../../daten/beute.json';
import { eines, klemme, mische } from './rechnen';
import type { Griff, Ort, Umfeld } from './typen';

const K = kurbeln;

/** Wohin der Korb soll. Alle Höhen gelten für die Mitte des Korbs, größer heißt weiter unten. */
export interface Brett {
  nr: number;
  bild: string;
  /** Mitte des leuchtenden Streifens */
  y: number;
  /** So weit reicht der Streifen nach oben und unten */
  halb: number;
  /** Fährt der Korb bis hierher, stößt er ans Glas */
  anstoss: number;
  /** 1: hinunter zum Ziel, -1: hinauf */
  richtung: 1 | -1;
}

/** Wo das Glas hinter diesem Ziel oben anfängt. Sein Brett liegt gleich darunter. */
export function glasOben({ anstoss, richtung }: Brett): number {
  return richtung > 0 ? anstoss + K.korb.halb : anstoss - K.korb.halb - K.glas.brett - K.glas.hoehe;
}

/** Das Rad: den Korb am Seil in den Streifen lassen und dort stillhalten. Dahinter steht ein Glas. */
export class Kurbeln implements Griff {
  /** Höhe der Korbmitte */
  korb = K.start;
  /** Fehlt kurz, während das Gemüse in den Korb rollt */
  ziel?: Brett;
  /** So lange hält er schon still im Streifen */
  haltMs = 0;
  /** So lange schwingt er noch zurück, bis dahin zählt das Rad nicht */
  schwingtMs = 0;
  /** Wo diese Fahrt begonnen hat */
  private von = K.start;
  /** Wo er stillzuhalten begonnen hat */
  private anker = K.start;
  /** Ganzer Weg dieser Fahrt, samt allem Hin und Her */
  private gefahren = 0;
  private ms = 0;
  private rollMs = 0;
  private nr = 0;

  constructor(private readonly umfeld: Umfeld) {
    this.legeHin();
  }

  /** 0 bis 1: wie viel vom Stillhalten geschafft ist */
  get fortschritt(): number {
    return Math.min(1, this.haltMs / K.haltMs);
  }

  bewege(): void {}

  druecke(): void {
    this.umfeld.melde({ art: 'hinweis', ort: this.ort, text: 'drehen' });
  }

  drueckeRechts(): void {
    this.druecke();
  }

  lasse(): void {}

  drehe(rasten: number): void {
    if (this.schwingtMs > 0) return;
    const vorher = this.korb;
    this.korb = klemme(vorher + rasten * K.raste, K.weg.oben, K.weg.unten);
    const { ziel } = this;
    if (ziel && (this.korb - ziel.anstoss) * ziel.richtung >= 0) return this.stosseAn(ziel, vorher);
    this.gefahren += Math.abs(this.korb - vorher);
  }

  schritt(ms: number): void {
    if (this.rollMs > 0) {
      this.rollMs -= ms;
      if (this.rollMs > 0) return;
      this.legeHin();
      return this.umfeld.melde({ art: 'neu' });
    }
    this.ms += ms;
    if (this.schwingtMs > 0) {
      this.schwingtMs -= ms;
      return;
    }
    const ziel = this.ziel!;
    if (Math.abs(this.korb - ziel.y) > ziel.halb || Math.abs(this.korb - this.anker) > K.ruhigPixel) {
      this.anker = this.korb;
      this.haltMs = 0;
      return;
    }
    this.haltMs += ms;
    if (this.haltMs < K.haltMs) return;
    const ruhe = Math.min(1, Math.abs(this.korb - this.von) / this.gefahren);
    this.ziel = undefined;
    this.haltMs = 0;
    this.rollMs = K.rollMs;
    this.umfeld.gelungen(this.ort, this.ms, ruhe);
  }

  unterbrich(): void {
    this.haltMs = 0;
    this.schwingtMs = 0;
  }

  private get ort(): Ort {
    return { x: K.korb.x, y: this.korb };
  }

  /** Es klirrt, und der Korb ist wieder dort, wo er losgefahren ist. */
  private stosseAn(ziel: Brett, vorher: number): void {
    this.gefahren += Math.abs(ziel.anstoss - vorher);
    this.korb = this.anker = this.von;
    this.haltMs = 0;
    this.schwingtMs = K.zurueckMs;
    this.umfeld.klirre({ x: K.glas.x, y: glasOben(ziel) + K.glas.hoehe / 2 });
  }

  /**
   * Das nächste Ziel liegt ein paar Rasten über oder unter dem Korb. Der Streifen ist immer breiter als
   * eine Raste, und auch das Glas dahinter muss ins Bild passen.
   */
  private legeHin(): void {
    const { schwierigkeit, zufall } = this.umfeld;
    const halb = Math.round(mische(K.streifen, schwierigkeit));
    const bisGlas = halb + Math.round(mische(K.glasAbstand, schwierigkeit));
    const aussen = bisGlas + K.korb.halb + K.glas.hoehe + K.glas.brett;
    const oben = Math.max(K.weg.oben + bisGlas, K.bild.oben + aussen);
    const unten = Math.min(K.weg.unten - bisGlas, K.bild.unten - aussen);
    const weit = K.abstandRasten * K.raste;
    const hoehen: number[] = [];
    for (let y = oben; y <= unten; y++) if (Math.abs(y - this.korb) >= weit) hoehen.push(y);
    const y = eines(hoehen, zufall);
    const richtung = y > this.korb ? 1 : -1;
    this.ziel = { nr: ++this.nr, bild: eines(beute.kurbeln, zufall), y, halb, anstoss: y + richtung * bisGlas, richtung };
    this.von = this.anker = this.korb;
    this.gefahren = this.ms = this.haltMs = 0;
  }
}
