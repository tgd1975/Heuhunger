import schleichen from '../../daten/arten/schleichen.json';
import { abstand, klemme, mische, zwischen } from './rechnen';
import type { Ort, Zufall } from './typen';

const S = schleichen;
/** So viele Stützpunkte liegen zwischen zwei Bögen */
const FEIN = 20;

/** Ein geschwungener Weg quer über den Tisch, links und rechts dicht mit Gläsern gesäumt. */
export class Strecke {
  readonly punkte: Ort[] = [];
  readonly glaeser: Ort[] = [];
  /** Halbe Breite der Gasse */
  readonly halb: number;
  readonly laenge: number;
  /** Weglänge vom Anfang bis zu jedem Punkt */
  private readonly bis: number[] = [0];

  constructor(startY: number, nachRechts: boolean, schwierigkeit: number, zufall: Zufall) {
    this.halb = mische(S.halb, schwierigkeit);
    this.legeWeg(startY, nachRechts, mische(S.hub, schwierigkeit), zufall);
    for (let i = 1; i < this.punkte.length; i++) this.bis.push(this.bis[i - 1] + abstand(this.punkte[i - 1], this.punkte[i]));
    this.laenge = this.bis[this.bis.length - 1];
    this.stelleGlaeser();
  }

  get ende(): Ort {
    return this.punkte[this.punkte.length - 1];
  }

  /** Der Punkt nach dieser Weglänge. */
  punkt(s: number): Ort {
    const i = this.bis.findIndex((b) => b >= s);
    return this.punkte[i < 0 ? this.punkte.length - 1 : i];
  }

  /** Nächster Punkt am Weg, gesucht nur rund um die Stelle, an der man gerade ist. */
  naechster(ort: Ort, s: number): { s: number; abstand: number } {
    let best = { s, abstand: Infinity };
    this.punkte.forEach((p, i) => {
      if (Math.abs(this.bis[i] - s) > S.halb[0] * 2) return;
      const a = abstand(p, ort);
      if (a < best.abstand) best = { s: this.bis[i], abstand: a };
    });
    return best;
  }

  /** Gleich weite Bögen, dazwischen weich verbunden (Catmull-Rom). */
  private legeWeg(startY: number, nachRechts: boolean, hub: number, zufall: Zufall): void {
    const hoehen = [startY];
    let hinauf = zufall() < 0.5;
    for (let i = 1; i < S.bogen; i++) {
      const alt = hoehen[i - 1];
      if (alt - hub < S.obenY) hinauf = false;
      else if (alt + hub > S.untenY) hinauf = true;
      hoehen.push(klemme(alt + (hinauf ? -1 : 1) * hub * zwischen(0.55, 1, zufall), S.obenY, S.untenY));
      // Meistens geht es im Zickzack, manchmal zweimal in dieselbe Richtung.
      if (zufall() < 0.75) hinauf = !hinauf;
    }
    const y = (i: number): number => hoehen[klemme(i, 0, S.bogen - 1)];
    const [von, bis] = nachRechts ? [S.vonX, S.bisX] : [S.bisX, S.vonX];
    const stuecke = (S.bogen - 1) * FEIN;
    for (let n = 0; n <= stuecke; n++) {
      const i = Math.min(S.bogen - 2, Math.floor(n / FEIN));
      const t = n / FEIN - i;
      const [a, b, c, d] = [y(i - 1), y(i), y(i + 1), y(i + 2)];
      const hoehe = b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
      this.punkte.push({ x: von + ((bis - von) * n) / stuecke, y: klemme(hoehe, S.obenY, S.untenY) });
    }
  }

  private stelleGlaeser(): void {
    const weit = this.halb + S.glas;
    for (const seite of [-1, 1]) {
      let letztes: Ort | undefined;
      for (let i = 1; i < this.punkte.length - 1; i++) {
        const [vor, nach] = [this.punkte[i - 1], this.punkte[i + 1]];
        const l = abstand(vor, nach);
        const glas = { x: this.punkte[i].x - (seite * weit * (nach.y - vor.y)) / l, y: this.punkte[i].y + (seite * weit * (nach.x - vor.x)) / l };
        if (letztes && abstand(letztes, glas) < S.glas * 2 - 1) continue;
        // In engen Kurven stünde es sonst in der Gasse.
        if (this.punkte.some((p) => abstand(p, glas) < weit - 0.5)) continue;
        this.glaeser.push(glas);
        letztes = glas;
      }
    }
  }
}
