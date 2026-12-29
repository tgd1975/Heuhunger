import beute from '../../daten/beute.json';
import regeln from '../../daten/regeln.json';
import schnappen from '../../daten/arten/schnappen.json';
import { Handweg } from './Handweg';
import { abstand, inEllipse, klemme, mische, zwischen } from './rechnen';
import type { Beute, Griff, Ort, Umfeld } from './typen';

const S = schnappen;
const F = regeln.feld;

export interface Ziel extends Ort {
  nr: number;
  beute: Beute;
  vx: number;
  vy: number;
  alter: number;
  /** Danach verschwindet es, wer noch schnell klickt, bekommt es trotzdem */
  bleibt: number;
}

/** Zielen und klicken: Ein Stück Gemüse taucht auf, rollt ein wenig und ist bald wieder weg. */
export class Schnappen implements Griff {
  ziel?: Ziel;
  private pause = S.ersterMs;
  private nr = 0;
  private weg?: Handweg;

  constructor(private readonly umfeld: Umfeld) {}

  bewege(von: Ort, nach: Ort): void {
    this.weg?.weiter(von, nach);
  }

  druecke(ort: Ort): void {
    const z = this.ziel;
    if (!z || !inEllipse(ort, z, z.beute.b * 1.2 + S.rand * 2, z.beute.h * 1.2 + S.rand * 2)) return this.umfeld.klirre(ort);
    this.raeumeWeg();
    this.umfeld.gelungen(z, z.alter, this.weg?.ruhe(ort) ?? 1);
  }

  lasse(): void {}

  schritt(ms: number): void {
    const z = this.ziel;
    if (!z) {
      this.pause -= ms;
      if (this.pause <= 0) this.legeHin();
      return;
    }
    z.alter += ms;
    z.x += (z.vx * ms) / 1000;
    z.y += (z.vy * ms) / 1000;
    if (z.x < F.links + z.beute.b / 2 || z.x > F.rechts - z.beute.b / 2) z.vx = Math.sign(160 - z.x) * Math.abs(z.vx);
    if (z.y < F.oben + z.beute.h / 2 || z.y > F.unten - z.beute.h / 2) z.vy = Math.sign(100 - z.y) * Math.abs(z.vy);
    if (z.alter < z.bleibt + S.gehtMs) return;
    this.raeumeWeg();
    this.umfeld.verpasst(z);
  }

  unterbrich(): void {
    this.ziel = undefined;
    this.pause = S.ersterMs;
  }

  private raeumeWeg(): void {
    this.ziel = undefined;
    this.pause = S.pauseMs;
  }

  /** Je kniffliger, desto kleiner das Gemüse, mit etwas Abwechslung. */
  private suchAus(): Beute {
    const { schwierigkeit, zufall } = this.umfeld;
    const letztes = beute.schnappen.length - 1;
    return beute.schnappen[klemme(Math.round(schwierigkeit * letztes + zwischen(-1, 1, zufall)), 0, letztes)];
  }

  private legeHin(): void {
    const { schwierigkeit, zufall, zeiger } = this.umfeld;
    const stueck = this.suchAus();
    const ort = { x: 0, y: 0 };
    // Es soll einen Weg zu fahren geben, nicht zufällig schon unter dem Zeiger liegen.
    do {
      ort.x = zwischen(F.links + stueck.b / 2, F.rechts - stueck.b / 2, zufall);
      ort.y = zwischen(F.oben + stueck.h / 2, F.unten - stueck.h / 2, zufall);
    } while (abstand(ort, zeiger) < S.abstandMin);
    const tempo = mische(S.rollt, schwierigkeit);
    const richtung = zufall() * Math.PI * 2;
    this.ziel = {
      ...ort,
      nr: ++this.nr,
      beute: stueck,
      vx: Math.cos(richtung) * tempo,
      vy: Math.sin(richtung) * tempo,
      alter: 0,
      bleibt: mische(S.bleibtMs, schwierigkeit),
    };
    this.weg = new Handweg({ ...zeiger });
    this.umfeld.melde({ art: 'neu' });
  }
}
