import { KACHEL } from './geometrie';
import type { Haltung, Rechteck, Wer } from './typen';

export const MASSE: Record<Haltung, { b: number; h: number }> = {
  normal: { b: 26, h: 14 },
  kriechen: { b: 26, h: 7 },
  maennchen: { b: 14, h: 30 },
};

export class Figurkoerper implements Rechteck {
  x: number;
  y: number;
  b = MASSE.normal.b;
  h = MASSE.normal.h;
  vx = 0;
  vy = 0;
  blick: 1 | -1 = 1;
  haltung: Haltung = 'normal';
  aufBoden = false;
  /** Worauf die Figur steht, falls es sich bewegen kann. */
  traeger?: object;
  seitBoden = 1;
  sprungWunsch = 1;
  schiebt = false;
  /** Wohin diese Figur in diesem Schritt laufen will. Nur zu zweit gesetzt. */
  will: -1 | 0 | 1 = 0;
  /** Sekunden, die die Figur schon vergeblich schiebt. */
  druck = 0;
  deckung = false;
  blatt = false;
  /** Ursprünglicher Platz des getragenen Blatts. */
  blattHeim?: { x: number; y: number };
  /** Ort der letzten Deckung (Mitte), von dort zählt Muffins Reichweite. */
  anker: number;
  mutlos = false;
  /** Bleibt stehen, weil er zuerst schauen will. */
  zoegert = false;
  popcorn = 0;
  rund = 0;
  sinnZeit = 0;
  kauZeit = 0;
  gefangen = 0;
  folgt = false;
  /** Was diese Figur im Garten selbst gefressen hat. */
  ernte = 0;
  rueckzug: { x: number; y: number };
  kleeZeiten: number[] = [];

  constructor(
    readonly wer: Wer,
    spalte: number,
    zeile: number,
  ) {
    this.x = spalte * KACHEL + (KACHEL - this.b) / 2;
    this.y = (zeile + 1) * KACHEL - this.h;
    this.anker = this.x + this.b / 2;
    this.rueckzug = { x: this.anker, y: this.y + this.h };
  }
}
