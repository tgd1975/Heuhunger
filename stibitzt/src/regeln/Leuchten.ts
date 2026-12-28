import leuchten from '../../daten/arten/leuchten.json';
import beute from '../../daten/beute.json';
import { Kriechweg, type Raum } from './Kriechweg';
import { abstand, eines, klemme, mische, zwischen } from './rechnen';
import type { Griff, Ort, Umfeld, Zufall } from './typen';

const L = leuchten;

export interface Gemuese extends Ort {
  nr: number;
  bild: string;
}

/** Dranbleiben: Muffin kriecht zum Gemüse, aber nur, solange er im Licht der Maus sitzt. */
export class Leuchten implements Griff {
  muffin: Ort;
  /** Fehlt, während er frisst */
  ziel?: Gemuese;
  weg!: Kriechweg;
  /** So weit ist er am Weg */
  s = 0;
  /** Sitzt er gerade im Finstern, so lange schon */
  dunkelMs = 0;
  /** Er hat gefiept und fiept erst wieder, wenn er dazwischen im Licht war */
  gefiept = false;
  kriecht = false;
  private letztes: Ort;
  private schmaus = 0;
  private nr = 0;
  private ms = 0;
  private unterwegs = 0;
  /** Wie nah die Lampe war, mal die Millisekunden, die sie es war */
  private nahe = 0;

  constructor(private readonly umfeld: Umfeld) {
    this.muffin = fern(umfeld.zeiger, L.startAbstand, L.raum, umfeld.zufall);
    this.letztes = this.muffin;
    this.legeHin();
  }

  /** Halbmesser des Lichtkreises: je kniffliger, desto kleiner. */
  get halbmesser(): number {
    return mische(L.licht, this.umfeld.schwierigkeit);
  }

  /** Wo die Lampe gerade hinleuchtet */
  get lampe(): Ort {
    return this.umfeld.zeiger;
  }

  get imLicht(): boolean {
    return abstand(this.lampe, this.muffin) <= this.halbmesser;
  }

  get schmaust(): boolean {
    return this.schmaus > 0;
  }

  bewege(): void {}

  druecke(): void {}

  lasse(): void {}

  schritt(ms: number): void {
    if (this.schmaus > 0) {
      this.schmaus -= ms;
      if (this.schmaus > 0) return;
      this.legeHin();
      return this.umfeld.melde({ art: 'neu' });
    }
    this.ms += ms;
    this.nahe += (1 - Math.min(abstand(this.lampe, this.muffin), L.ruheWeit) / L.ruheWeit) * ms;
    this.kriecht = this.imLicht;
    if (!this.kriecht) return this.warte(ms);
    this.dunkelMs = 0;
    this.gefiept = false;
    this.krieche(ms);
  }

  /** Nach Licht oder Pause hat die Hand wieder die volle Zeit, ihn zu finden. */
  unterbrich(): void {
    this.dunkelMs = 0;
  }

  private warte(ms: number): void {
    this.dunkelMs += ms;
    if (this.gefiept || this.dunkelMs < mische(L.geduldMs, this.umfeld.schwierigkeit)) return;
    this.gefiept = true;
    this.umfeld.fiepe(this.muffin, 'muffin');
  }

  private krieche(ms: number): void {
    this.unterwegs += ms;
    // Er ist nicht gleichmäßig unterwegs: einmal trödelt er, einmal hat er es eilig.
    const laune = 1 + L.schwankung * Math.sin((this.unterwegs / L.wellenMs) * Math.PI * 2);
    this.s += (mische(L.tempo, this.umfeld.schwierigkeit) * laune * ms) / 1000;
    this.muffin = this.weg.punkt(this.s);
    if (this.weg.laenge - this.s > L.maulweit) return;
    const ziel = this.ziel!;
    this.ziel = undefined;
    this.kriecht = false;
    this.schmaus = L.schmausMs;
    this.umfeld.gelungen(ziel, this.ms, this.nahe / this.ms);
  }

  /** Das nächste Gemüse liegt ein gutes Stück vom letzten weg. */
  private legeHin(): void {
    const { schwierigkeit, zufall } = this.umfeld;
    const ort = fern(this.letztes, L.abstandMin, L.raum, zufall);
    this.letztes = ort;
    this.ziel = { ...ort, nr: ++this.nr, bild: eines(beute.leuchten, zufall) };
    const kurven = Math.round(klemme(mische(L.kurven, schwierigkeit) + zwischen(-0.4, 0.4, zufall), 1, L.kurven[1]));
    this.weg = new Kriechweg(this.muffin, ort, kurven, mische(L.bogen, schwierigkeit), L.raum, zufall);
    this.s = this.ms = this.nahe = 0;
  }
}

/** Ein Ort im Raum, mindestens so weit weg. Findet der Würfel keinen, ist es die fernste Ecke. */
function fern(von: Ort, weit: number, raum: Raum, zufall: Zufall): Ort {
  for (let i = 0; i < 40; i++) {
    const ort = { x: zwischen(raum.links, raum.rechts, zufall), y: zwischen(raum.oben, raum.unten, zufall) };
    if (abstand(ort, von) >= weit) return ort;
  }
  const ecken = [raum.links, raum.rechts].flatMap((x) => [raum.oben, raum.unten].map((y) => ({ x, y })));
  return ecken.reduce((a, b) => (abstand(b, von) > abstand(a, von) ? b : a));
}
