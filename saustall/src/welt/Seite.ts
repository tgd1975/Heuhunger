import { Ding } from './Ding';
import { insKorb, ticke } from './Einzelsocke';
import { moebelBei, stelleAuf, type Moebel } from './Moebel';
import { plane, type Tropfen } from './Regen';
import { Spielfigur } from './Spielfigur';
import { bestelle, type Revier } from './stoerer/bestelle';
import { Sauger } from './stoerer/Sauger';
import { Sperre } from './stoerer/Sperre';
import type { Stoerer } from './stoerer/Stoerer';
import { NICHTS, type Eingaben, type Ereignis, type Leveldaten, type Moebelart, type Spielart, type Stoerplan, type Wer } from './typen';
import { DINGE, sorteVon, WERTE } from './werte';

const { punkte: P, zimmer, korb, kippen } = WERTE;

/**
 * Ein Teil des Zimmers mit allem, was zusammengehört: Möbel, Dinge, Punkte und wer darin aufräumt.
 * Allein und miteinander ist das das ganze Zimmer, gegeneinander hat jede Figur ihre Hälfte.
 */
export class Seite {
  /** Eine Figur, miteinander zwei: erst die links sitzt, dann die rechts. */
  readonly figuren: Spielfigur[];
  readonly moebel: Moebel[];
  readonly dinge: Ding[] = [];
  punkte = 0;
  /** Alles, was hier heruntergekommen ist */
  gefallen = 0;
  /** Für die Abrechnung am Ende. `doppelt` sind die zugeworfenen unter den eingeräumten Dingen. */
  readonly bilanz = { eingeraeumt: 0, doppelt: 0, gefressen: 0, unterm: 0, stapel: 0, geschluckt: 0 };
  /** Störenfriede, die gerade da sind oder sich angekündigt haben */
  readonly stoerer: Stoerer[] = [];
  private readonly regen: Tropfen[];
  /** Wer noch kommt. Neben dem Regen, damit er daran nichts verschiebt. */
  private readonly besuch: Stoerplan[];
  private readonly revier: Revier;
  private readonly von: number;
  private readonly bis: number;
  private readonly wurfart: 'wurf' | 'zuwurf';

  constructor(
    level: Leveldaten,
    art: Spielart,
    wer: Wer[],
    readonly rechts: boolean,
    private readonly melde: (e: Ereignis) => void,
  ) {
    const { breite, rand } = zimmer;
    this.wurfart = art === 'miteinander' ? 'zuwurf' : 'wurf';
    this.von = rechts ? breite / 2 + rand : rand;
    this.bis = art === 'gegeneinander' && !rechts ? breite / 2 - rand : breite - rand;
    this.moebel = stelleAuf(level, art, rechts);
    // Gleichmäßig verteilt, die Äußeren schauen zur Mitte.
    this.figuren = wer.map((w, i) => {
      const x = this.von + ((this.bis - this.von) * (i + 1)) / (wer.length + 1);
      return new Spielfigur(w, x, rechts || i ? -1 : 1, this.von, this.bis);
    });
    this.regen = plane(level, this.bis - this.von, art === 'miteinander' ? WERTE.miteinander.mehr : 1);
    this.besuch = [...(level.stoerer ?? [])].sort((a, b) => a.ab - b.ab);
    const mitte = (art: Moebelart): number => {
      const m = this.moebel.find((k) => k.art === art)!;
      return m.x + m.b / 2;
    };
    this.revier = { von: this.von, bis: this.bis, rechts, halb: art === 'gegeneinander', mitte };
  }

  /** Kommt noch etwas herunter? */
  get leer(): boolean {
    return !this.regen.length;
  }

  /** Schritt, in dem das letzte Ding an die Kante kommt */
  get letztes(): number {
    return this.regen.at(-1)?.ab ?? 0;
  }

  /** Was noch nicht aufgeräumt ist, auch in den Körben und in der Luft. */
  get rest(): number {
    return this.figuren.reduce((n, f) => n + f.korb.length, this.dinge.length);
  }

  /** Sitzt gerade jemand darauf? */
  gesperrt(moebel: Moebelart): boolean {
    return this.stoerer.some((s) => s instanceof Sperre && s.unterwegs && s.moebel === moebel);
  }

  /** Gegeneinander: Mist von drüben. Die Stücke fallen weit auseinander, damit man laufen muss. */
  bekommt(anzahl: number, zeit: number): void {
    const mist = Object.keys(DINGE).filter((n) => sorteVon(n) === 'mist');
    for (let i = 0; i < anzahl; i++) {
      const nr = this.gefallen + this.regen.length;
      this.regen.push({ was: mist[nr % mist.length], ab: zeit + (i + 1) * WERTE.duell.abstand, ort: ((nr * 5 + 3) % 11) / 10, seite: 1 });
    }
    this.regen.sort((a, b) => a.ab - b.ab);
  }

  schritt(zeit: number, eingaben: Eingaben): void {
    while (this.regen.length && this.regen[0].ab <= zeit) this.lasseFallen(this.regen.shift()!);
    for (const f of this.figuren) {
      const was = f.schritt(eingaben[f.wer] ?? NICHTS);
      if (was) this.melde({ art: was, wer: f.wer, x: f.x, y: f.y });
    }
    this.stoere(zeit);
    for (const d of [...this.dinge]) {
      if (d.schritt()) this.melde({ art: 'liegt', was: d.was, x: d.x, y: d.y });
      if (d.lebt) d.fliehe(this.figuren.map((f) => f.x));
      const f = this.faenger(d);
      if (!f) continue;
      if (d.sorte === 'leckerli') this.friss(f, d);
      else this.fange(f, d);
    }
    for (const f of this.figuren) if (f.tief && !f.bueckt && !f.schreck) this.hebeAuf(f);
    for (const f of this.figuren) if (eingaben[f.wer]?.neu.tun && !f.schreck) this.tu(f);
    // Erst jetzt: Wer im letzten Moment einräumt, erwischt die Einzelsocke noch.
    for (const f of this.figuren) this.zapple(f);
  }

  /** Das Zimmer zählt bei der Kontrolle, wie es dann ist. */
  rechneAb(): void {
    this.gib(-this.rest * P.rest);
  }

  private gib(punkte: number): void {
    this.punkte = Math.max(0, this.punkte + punkte);
  }

  private lasseFallen({ was, ort, seite }: Tropfen): void {
    // Rechts fällt alles gespiegelt, damit es für beide gleich ist.
    const x = this.rechts ? this.bis - ort * (this.bis - this.von) : this.von + ort * (this.bis - this.von);
    this.dinge.push(new Ding(was, x, this.rechts ? (seite === 1 ? -1 : 1) : seite, this.von - 4, this.bis + 4));
    this.gefallen++;
    this.melde({ art: 'wackelt', was, x });
  }

  private stoere(zeit: number): void {
    while (this.besuch.length && this.besuch[0].ab <= zeit) this.kuendige(bestelle(this.besuch.shift()!, this.revier));
    for (const s of [...this.stoerer]) {
      s.schritt();
      if (s instanceof Sauger) this.sauge(s);
      if (s instanceof Sperre && s.zeit === WERTE.besetzt.vorwarnung + 1) this.melde({ art: 'setzt', moebel: s.moebel, x: s.x });
      const getroffen = this.figuren.filter((f) => s.trifft(f));
      for (const f of getroffen) if (!f.sicher) this.kippe(f, s);
      // Der Polster zerplatzt auch an einer Figur, die nichts umwirft.
      const federn = s.art === 'polster' && (s.weg || getroffen.length > 0);
      if (federn) this.melde({ art: 'federn', x: s.x, y: s.y });
      if (federn || s.weg) this.stoerer.splice(this.stoerer.indexOf(s), 1);
    }
  }

  private kuendige(s: Stoerer): void {
    this.stoerer.push(s);
    if (s instanceof Sauger) this.melde({ art: 'sauger', x: s.x, richtung: s.richtung });
    else if (s instanceof Sperre) this.melde({ art: 'telefon', moebel: s.moebel, x: s.x });
    else this.melde({ art: 'polster', x: s.x });
  }

  private sauge(s: Sauger): void {
    for (const d of [...this.dinge]) {
      if (!s.schluckt(d)) continue;
      this.nimmWeg(d);
      this.bilanz.geschluckt++;
      this.melde({ art: 'schluckt', was: d.was, x: d.x, y: d.y });
    }
    for (const f of this.figuren) {
      if (s.drueber.has(f) || !s.unter(f) || f.sicher || s.trifft(f) || f.amBoden) continue;
      s.drueber.add(f);
      this.melde({ art: 'drueber', wer: f.wer, x: f.x, y: f.y });
    }
  }

  /** Alles aus dem Korb liegt danach rundherum. Verloren geht nichts, Doppeltes bleibt doppelt. */
  private kippe(figur: Spielfigur, durch: Stoerer): void {
    const [links, rechts] = [this.von - 4, this.bis + 4];
    // An der Wand rückt die ganze Streuung ins Zimmer, sonst läge alles auf einem Haufen.
    const platz = Math.max(...kippen.weit.map(Math.abs));
    const mitte = Math.max(links + platz, Math.min(rechts - platz, figur.x));
    figur.korb.splice(0).forEach(({ was, doppelt }, i) => {
      const weit = mitte - figur.x + kippen.weit[i % kippen.weit.length] * (this.rechts ? -1 : 1);
      const d = new Ding(was, figur.x, weit < 0 ? -1 : 1, links, rechts);
      d.doppelt = doppelt;
      d.kippe(figur.x, figur.y - korb.hoehe - i * korb.jeDing, weit);
      this.dinge.push(d);
      if (durch instanceof Sauger) durch.verschont.add(d);
    });
    figur.erschrick();
    this.melde({ art: 'kippt', wer: figur.wer, durch: durch.art, x: figur.x, y: figur.y });
  }

  private nimmWeg(d: Ding): void {
    this.dinge.splice(this.dinge.indexOf(d), 1);
  }

  /**
   * Wer das Ding in diesem Schritt bekommt. Mit zwei Körben zählt, welcher es zuerst erreicht, also der höhere,
   * bei Gleichstand, wer näher dran ist. Leckerlis bekommt, wer näher dran ist.
   */
  private faenger(d: Ding): Spielfigur | undefined {
    const lecker = d.sorte === 'leckerli';
    const dran = this.figuren.filter((f) => (lecker ? f.beruehrt(d) : f.faengt(d)));
    const weg = (f: Spielfigur): number => Math.abs(d.x - f.x);
    return dran.sort((a, b) => (lecker ? 0 : a.fangY - b.fangY) || weg(a) - weg(b))[0];
  }

  private friss(figur: Spielfigur, d: Ding): void {
    this.nimmWeg(d);
    figur.flott = WERTE.leckerli.zeit;
    this.bilanz.gefressen++;
    this.gib(P.leckerli);
    this.melde({ art: 'frisst', wer: figur.wer, punkte: P.leckerli, x: d.x, y: d.y });
  }

  private fange(figur: Spielfigur, d: Ding): void {
    if (figur.voll) {
      d.wirf(d.x, figur.fangY, d.x < figur.x ? -1 : 1, 'abprall');
      this.melde({ art: 'prallt', x: d.x, y: d.y });
      return;
    }
    this.nimmWeg(d);
    const zugeworfen = !d.doppelt && !!d.werfer && d.werfer !== figur.wer;
    figur.korb.push(insKorb(d.was, d.doppelt || zugeworfen));
    this.melde({ art: 'faengt', wer: figur.wer, was: d.was, x: d.x, y: d.y, voll: figur.voll });
    if (zugeworfen) this.melde({ art: 'doppelt', wer: figur.wer, x: d.x, y: d.y });
  }

  private hebeAuf(figur: Spielfigur): void {
    if (figur.voll) return;
    const weg = (d: Ding): number => Math.abs(d.x - figur.x);
    const [d] = this.dinge.filter((k) => k.lage === 'liegt' && k.sorte !== 'leckerli' && weg(k) <= WERTE.aufheben.weite).sort((a, b) => weg(a) - weg(b));
    if (!d) return;
    this.nimmWeg(d);
    figur.korb.push(insKorb(d.was, d.doppelt));
    figur.bueckt = WERTE.figur[figur.wer].aufhebenAlle;
    this.melde({ art: 'hebtAuf', wer: figur.wer, was: d.was, x: d.x, y: d.y, voll: figur.voll });
  }

  /** Der eine Knopf: weg mit dem obersten Ding. Wohin, hängt davon ab, wo man steht. */
  private tu(figur: Spielfigur): void {
    const oben = figur.korb.at(-1);
    if (!oben) return;
    const m = moebelBei(this.moebel, figur.x);
    if (!m) this.wirf(figur);
    else if (m.nimmt === null) this.stopfe(figur);
    else if (this.gesperrt(m.art)) this.melde({ art: 'besetzt', moebel: m.art, x: m.x + m.b / 2 });
    else if (m.nimmt === sorteVon(oben.was)) this.raeumeEin(figur, m.art);
    else this.melde({ art: 'klappert', moebel: m.art, x: m.x + m.b / 2 });
  }

  /** Die Einzelsocke bleibt nicht im Korb. Hupft sie aus der Mitte, rutscht der Rest nach. */
  private zapple(figur: Spielfigur): void {
    const { beginnt, hupfen } = ticke(figur.korb);
    if (beginnt) this.melde({ art: 'zappelt', wer: figur.wer, x: figur.x, y: figur.y });
    for (const i of hupfen) {
      const y = figur.y - korb.hoehe - i * korb.jeDing;
      const [{ was, doppelt }] = figur.korb.splice(i, 1);
      // Dorthin, wo mehr Platz ist. Genau in der Mitte ist das auf beiden Seiten gespiegelt.
      const zurMitte = (this.von + this.bis) / 2 - figur.x;
      const seite = zurMitte > 0 || (zurMitte === 0 && !this.rechts) ? 1 : -1;
      const d = new Ding(was, figur.x, seite, this.von - 4, this.bis + 4);
      d.doppelt = doppelt;
      d.hupf(figur.x, y, seite);
      this.dinge.push(d);
      this.melde({ art: 'hupft', wer: figur.wer, x: figur.x, y });
    }
  }

  private raeumeEin(figur: Spielfigur, moebel: Moebelart): void {
    const { korb: stapel, x, wer } = figur;
    const sorte = sorteVon(stapel.at(-1)!.was);
    let [nr, summe] = [0, 0];
    while (stapel.length && sorteVon(stapel.at(-1)!.was) === sorte) {
      const y = figur.fangY;
      const { was, doppelt } = stapel.pop()!;
      const punkte = P.stapel[Math.min(nr++, P.stapel.length - 1)] * (doppelt ? 2 : 1);
      summe += punkte;
      if (doppelt) this.bilanz.doppelt++;
      this.melde({ art: 'raeumtEin', wer, moebel, was, nr, punkte, x, y, ...(doppelt && { doppelt }) });
    }
    this.gib(summe);
    this.bilanz.eingeraeumt += nr;
    this.bilanz.stapel = Math.max(this.bilanz.stapel, nr);
    this.melde({ art: 'stapel', wer, anzahl: nr, punkte: summe, x, y: figur.y - korb.hoehe });
  }

  private stopfe(figur: Spielfigur): void {
    const { was } = figur.korb.pop()!;
    this.bilanz.unterm++;
    this.gib(-P.bett);
    this.melde({ art: 'stopft', wer: figur.wer, was, punkte: -P.bett, x: figur.x, y: figur.y });
  }

  private wirf(figur: Spielfigur): void {
    const { was, doppelt } = figur.korb.pop()!;
    const d = new Ding(was, figur.x, figur.blick, this.von - 4, this.bis + 4);
    d.wirf(figur.x, figur.fangY, figur.blick, this.wurfart);
    d.werfer = figur.wer;
    d.doppelt = doppelt;
    this.dinge.push(d);
    this.melde({ art: 'wirft', wer: figur.wer, x: d.x, y: d.y });
  }
}
