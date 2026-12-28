import { abstand, klemme, zwischen } from './rechnen';
import type { Ort, Zufall } from './typen';

/** So viele Stützpunkte liegen zwischen zwei Bögen */
const FEIN = 16;

export interface Raum {
  links: number;
  rechts: number;
  oben: number;
  unten: number;
}

export function imRaum({ x, y }: Ort, raum: Raum): Ort {
  return { x: klemme(x, raum.links, raum.rechts), y: klemme(y, raum.oben, raum.unten) };
}

function liegtIn({ x, y }: Ort, raum: Raum): boolean {
  return x >= raum.links && x <= raum.rechts && y >= raum.oben && y <= raum.unten;
}

/** Ein Weg in weichen Bögen von hier nach dort, der den Raum nie verlässt. */
export class Kriechweg {
  readonly punkte: Ort[] = [];
  readonly laenge: number;
  /** Weglänge vom Anfang bis zu jedem Punkt */
  private readonly bis: number[] = [0];

  /** `kurven`: so oft schwingt er zur Seite aus, abwechselnd links und rechts und höchstens `bogen` weit */
  constructor(von: Ort, nach: Ort, kurven: number, bogen: number, raum: Raum, zufall: Zufall) {
    this.legeWeg(this.stationen(von, nach, kurven, bogen, raum, zufall), raum);
    for (let i = 1; i < this.punkte.length; i++) this.bis.push(this.bis[i - 1] + abstand(this.punkte[i - 1], this.punkte[i]));
    this.laenge = this.bis[this.bis.length - 1];
  }

  /** Der Ort nach dieser Weglänge. */
  punkt(s: number): Ort {
    const i = this.bis.findIndex((b) => b >= s);
    if (i < 0) return this.punkte[this.punkte.length - 1];
    if (i === 0) return this.punkte[0];
    const q = (s - this.bis[i - 1]) / (this.bis[i] - this.bis[i - 1] || 1);
    const [a, b] = [this.punkte[i - 1], this.punkte[i]];
    return { x: a.x + (b.x - a.x) * q, y: a.y + (b.y - a.y) * q };
  }

  private stationen(von: Ort, nach: Ort, kurven: number, bogen: number, raum: Raum, zufall: Zufall): Ort[] {
    const weit = abstand(von, nach) || 1;
    const quer = { x: -(nach.y - von.y) / weit, y: (nach.x - von.x) / weit };
    let seite = zufall() < 0.5 ? -1 : 1;
    const dazwischen = Array.from({ length: kurven }, (_, i) => {
      const t = (i + 1) / (kurven + 1);
      const hub = seite * bogen * zwischen(0.6, 1, zufall);
      seite = -seite;
      const ort = (h: number): Ort => ({ x: von.x + (nach.x - von.x) * t + quer.x * h, y: von.y + (nach.y - von.y) * t + quer.y * h });
      // Am Rand schwingt er zur anderen Seite, sonst würde der Bogen dort platt gedrückt.
      const [hin, her] = [ort(hub), ort(-hub)];
      return imRaum(liegtIn(hin, raum) || !liegtIn(her, raum) ? hin : her, raum);
    });
    return [von, ...dazwischen, nach];
  }

  /** Die Stationen weich verbunden (Catmull-Rom). */
  private legeWeg(stationen: Ort[], raum: Raum): void {
    const letzte = stationen.length - 1;
    const s = (i: number): Ort => stationen[klemme(i, 0, letzte)];
    for (let n = 0; n <= letzte * FEIN; n++) {
      const i = Math.min(letzte - 1, Math.floor(n / FEIN));
      const t = n / FEIN - i;
      const weich = (a: number, b: number, c: number, d: number): number =>
        b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
      const [a, b, c, d] = [s(i - 1), s(i), s(i + 1), s(i + 2)];
      this.punkte.push(imRaum({ x: weich(a.x, b.x, c.x, d.x), y: weich(a.y, b.y, c.y, d.y) }, raum));
    }
  }
}
