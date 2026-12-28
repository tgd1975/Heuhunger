import beute from '../../daten/beute.json';
import tragen from '../../daten/arten/tragen.json';
import { Handweg } from './Handweg';
import { abstand, eines, inEllipse, mische, schritte, zwischen } from './rechnen';
import type { Beute, Griff, Ort, Umfeld } from './typen';

const T = tragen;

export interface Stueck extends Ort {
  nr: number;
  beute: Beute;
}

export interface Schuessel extends Ort {
  wer: string;
  /** Bild des Gemüses, das hier hineingehört */
  wunsch: string;
  /** So lange wartet er oder sie schon auf diesen Wunsch */
  wartetMs: number;
  geduldMs: number;
  gefiept: boolean;
}

/** Ziehen und ablegen: Gemüse in die richtige Schüssel, um die Gläser herum. */
export class Tragen implements Griff {
  readonly stuecke: Stueck[] = [];
  readonly schuesseln: Schuessel[];
  glaeser: Ort[] = [];
  /** Was die Maus gerade trägt. Das Stück bleibt so lange auf seinem Platz gemerkt. */
  getragen?: Stueck;
  private weg?: Handweg;
  private von: Ort = { x: 0, y: 0 };
  private nr = 0;
  private ms = 0;

  constructor(private readonly umfeld: Umfeld) {
    while (this.stuecke.length < T.stuecke) this.legeNach();
    this.schuesseln = T.schuesseln.map((s) => ({ ...s, wunsch: '', wartetMs: 0, geduldMs: 0, gefiept: false }));
    for (const s of this.schuesseln) this.wuensche(s);
    this.stelleGlaeser();
  }

  bewege(von: Ort, nach: Ort): void {
    if (!this.getragen) return;
    this.weg?.weiter(von, nach);
    for (const ort of schritte(von, nach)) {
      const glas = this.glaeser.find((g) => abstand(g, ort) < T.glas);
      if (!glas) continue;
      this.getragen = undefined;
      return this.umfeld.klirre(glas);
    }
  }

  druecke(ort: Ort): void {
    const r = T.rand * 2;
    const treffer = this.stuecke.filter((s) => inEllipse(ort, s, s.beute.b * 1.2 + r, s.beute.h * 1.2 + r));
    if (!treffer.length) return this.umfeld.klirre(ort);
    this.getragen = treffer.reduce((a, b) => (abstand(b, ort) < abstand(a, ort) ? b : a));
    this.von = ort;
    this.weg = new Handweg(ort);
    this.umfeld.melde({ art: 'genommen', ort });
  }

  lasse(ort: Ort): void {
    const stueck = this.getragen;
    if (!stueck) return;
    this.getragen = undefined;
    // Wer nur klickt, weiß noch nicht, dass man halten muss. Das ist kein Lärm.
    if (abstand(ort, this.von) <= T.tippPixel) return this.umfeld.melde({ art: 'hinweis', ort: stueck, text: 'halten' });
    const { breite, hoehe, rand } = T.schuessel;
    const s = this.schuesseln.find((k) => inEllipse(ort, k, breite + rand * 2, hoehe + rand * 2));
    if (!s) return this.umfeld.klirre(ort);
    if (s.wunsch !== stueck.beute.bild) {
      this.umfeld.melde({ art: 'mag_nicht', ort: s, wer: s.wer });
      return this.umfeld.klirre(s);
    }
    this.stuecke.splice(this.stuecke.indexOf(stueck), 1);
    this.umfeld.gelungen(s, this.ms, this.weg?.ruhe(ort) ?? 1);
    if (this.umfeld.ausklingt) return;
    this.ms = 0;
    this.legeNach();
    this.wuensche(s);
    this.stelleGlaeser();
    this.umfeld.melde({ art: 'neu' });
  }

  schritt(ms: number): void {
    this.ms += ms;
    for (const s of this.schuesseln) s.wartetMs += ms;
    // Nur einer auf einmal: Geht dabei das Licht an, fiept der andere erst danach.
    const s = this.schuesseln.find((k) => !k.gefiept && k.wartetMs >= k.geduldMs);
    if (!s) return;
    s.gefiept = true;
    this.umfeld.fiepe(s, s.wer);
  }

  /** Gleich wird gefiept. */
  unruhig(s: Schuessel): boolean {
    return !s.gefiept && s.wartetMs >= s.geduldMs - T.unruhigMs;
  }

  unterbrich(): void {
    this.getragen = undefined;
  }

  /** Etwas, das am Tisch liegt und das sich gerade niemand wünscht. Je kniffliger, desto kürzer die Geduld. */
  private wuensche(s: Schuessel): void {
    const vergeben = this.schuesseln.map((k) => k.wunsch);
    s.wunsch = eines(this.stuecke.map((k) => k.beute.bild).filter((b) => !vergeben.includes(b)), this.umfeld.zufall);
    s.wartetMs = 0;
    s.geduldMs = mische(T.geduldMs, this.umfeld.schwierigkeit);
    s.gefiept = false;
  }

  private legeNach(): void {
    const { zufall } = this.umfeld;
    const daliegt = this.stuecke.map((s) => s.beute.bild);
    const stueck = eines(beute.tragen.filter((b) => !daliegt.includes(b.bild)), zufall);
    const { links, rechts, oben, unten } = T.auflage;
    const ort = suchPlatz(() => ({ x: zwischen(links, rechts, zufall), y: zwischen(oben, unten, zufall) }), this.stuecke, T.abstand);
    this.stuecke.push({ ...ort, nr: ++this.nr, beute: stueck });
  }

  /** Je kniffliger, desto mehr Gläser stehen zwischen Gemüse und Schüsseln. */
  private stelleGlaeser(): void {
    const { schwierigkeit, zufall } = this.umfeld;
    const { links, rechts, oben, unten, abstand: weit } = T.glasreihe;
    this.glaeser = [];
    const anzahl = Math.round(mische(T.glaeser, schwierigkeit));
    for (let i = 0; i < anzahl; i++) {
      this.glaeser.push(suchPlatz(() => ({ x: zwischen(links, rechts, zufall), y: zwischen(oben, unten, zufall) }), this.glaeser, weit));
    }
  }
}

/** Würfelt, bis genug Abstand ist. Geht es sich nach vielen Versuchen nicht aus, gilt der beste. */
function suchPlatz(wuerfle: () => Ort, andere: Ort[], weit: number): Ort {
  let best = wuerfle();
  const luft = (o: Ort): number => Math.min(Infinity, ...andere.map((a) => abstand(a, o)));
  for (let i = 0; i < 60 && luft(best) < weit; i++) {
    const neu = wuerfle();
    if (luft(neu) > luft(best)) best = neu;
  }
  return best;
}
