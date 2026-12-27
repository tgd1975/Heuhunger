import regeln from '../../daten/regeln.json';
import { Buchstaben } from './Buchstaben';
import { Einrastschutz } from './Einrastschutz';
import { Gaesteliste } from './Gaesteliste';
import { fehlgriffabzug, trefferpunkte } from './punkte';
import type { Satz } from './Satz';
import { leererStand, vereine, type Tastenstand } from './statistik';
import { dauer, passeAn, tempo } from './tempo';
import type { Ereignis, Gast, Stufe, Taste, Zufall } from './typen';

const { gaeste: G, zuZweit: Z } = regeln;
/** In diesen Phasen gilt ein Tastendruck als Treffer. Beim Abtauchen drücken wir ein Auge zu. */
const FUETTERBAR = ['nase', 'da', 'wartet', 'geht'];
const SCHAUT = ['nase', 'da', 'wartet'];

/** Eine Runde: wer wo herausschaut, was ein Tastendruck bewirkt, Punkte und Tempo. Ohne Bild und Ton. */
export class Runde {
  zeit = 0;
  punkte = 0;
  serie = 0;
  laengsteSerie = 0;
  daneben = 0;
  verpasst = 0;
  gesaugt = 0;
  vorbei = false;
  anpassung = 1;
  gaeste: Gast[] = [];
  /** Nur diese Runde, ohne das Vorwissen */
  readonly stand: Tastenstand;
  readonly buchstaben: Buchstaben;
  private readonly liste: Gaesteliste;
  private readonly schutz: Einrastschutz;
  /** Fehlgriffe seit dem letzten Treffer */
  private fehlgriffe = 0;
  private ereignisse: Ereignis[] = [];
  private pause = regeln.ersterGastMs;
  private nr = 0;

  constructor(
    readonly stufe: Stufe,
    readonly satz: Satz,
    private readonly zufall: Zufall,
    /** Aus früheren Runden: Welche Tasten sind schwer? */
    private readonly vorwissen: Tastenstand = leererStand(satz.tasten),
  ) {
    this.stand = leererStand(satz.tasten);
    this.schutz = new Einrastschutz(satz);
    this.buchstaben = new Buchstaben(stufe, satz.tasten, zufall);
    this.liste = new Gaesteliste(stufe.zuZweit, satz, zufall);
  }

  get tempo(): number {
    return tempo(this.stufe.tempo, this.zeit, this.anpassung);
  }

  nimmEreignisse(): Ereignis[] {
    return this.ereignisse.splice(0);
  }

  // --- Eingabe ---------------------------------------------------------------

  druecke(taste: Taste): void {
    if (this.vorbei) return;
    this.schutz.gedrueckt(taste);
    const gast = this.gaeste.find((g) => g.taste === taste);
    if (!gast) this.triffLeeres(taste);
    else if (gast.wer === 'roboter') {
      if (SCHAUT.includes(gast.phase)) this.saugeEin(gast);
    } else if (FUETTERBAR.includes(gast.phase)) this.fuettere(gast);
  }

  lasse(taste: Taste): void {
    const gast = this.gaeste.find((g) => g.taste === taste && g.phase === 'haelt');
    if (!gast) return;
    this.wechsle(gast, 'wartet', Z.nochmalMs);
    this.ereignisse.push({ art: 'losgelassen', gast });
  }

  private fuettere(gast: Gast): void {
    if (!gast.gefuettert) {
      gast.gefuettert = true;
      const zuZweit = this.gehalten !== undefined;
      this.serie++;
      this.fehlgriffe = 0;
      this.laengsteSerie = Math.max(this.laengsteSerie, this.serie);
      const punkte = trefferpunkte(gast.alter, this.serie, zuZweit);
      this.punkte += punkte;
      this.stand[gast.taste].treffer++;
      this.stand[gast.taste].ms += gast.alter;
      this.anpassung = passeAn(this.anpassung, 'treffer', gast.alter);
      this.ereignisse.push({ art: 'treffer', gast, punkte, serie: this.serie, zuZweit });
    }
    if (gast.blatt === undefined) this.mampfe(gast);
    else {
      this.wechsle(gast, 'haelt', gast.blatt * Z.haeltMs);
      this.ereignisse.push({ art: 'haelt', gast });
      this.verschnaufe();
    }
  }

  private saugeEin(gast: Gast): void {
    const abzug = Math.min(this.punkte, regeln.punkte.roboterAbzug);
    this.punkte -= abzug;
    this.gesaugt++;
    this.wechsle(gast, 'saugt', regeln.saugtMs);
    this.ereignisse.push({ art: 'gesaugt', gast, abzug });
    this.verschnaufe();
  }

  private triffLeeres(taste: Taste): void {
    this.daneben++;
    const abzug = Math.min(this.punkte, fehlgriffabzug(++this.fehlgriffe));
    this.punkte -= abzug;
    this.serie = 0;
    this.anpassung = passeAn(this.anpassung, 'daneben');
    const gemeint = this.gaeste.find((g) => g.wer !== 'roboter' && SCHAUT.includes(g.phase));
    if (gemeint) this.merkeFehler(gemeint.taste);
    this.ereignisse.push({ art: 'daneben', taste, richtig: gemeint?.taste, abzug });
  }

  // --- Ablauf ----------------------------------------------------------------

  schritt(ms: number): void {
    if (this.vorbei) return;
    this.zeit += ms;
    for (const g of [...this.gaeste]) this.bewege(g, ms);
    this.pause -= ms;
    if (this.pause <= 0 && !this.schautWer && this.zeit < regeln.rundeMs - regeln.letzterGastMs) this.ladeEin();
    if (this.zeit < regeln.rundeMs) return;
    this.vorbei = true;
    this.ereignisse.push({ art: 'ende' });
  }

  /** Die Taste, die gerade für einen Gast gehalten wird. */
  get gehalten(): Taste | undefined {
    return this.gaeste.find((g) => g.phase === 'haelt')?.taste;
  }

  private get schautWer(): boolean {
    return this.gaeste.some((g) => SCHAUT.includes(g.phase));
  }

  private bewege(g: Gast, ms: number): void {
    g.alter += ms;
    g.rest -= ms;
    if (g.phase === 'haelt') g.blatt = Math.max(0, g.rest / Z.haeltMs);
    if (g.rest > 0) return;
    if (g.phase === 'nase') this.wechsle(g, 'da', g.bleibt);
    else if (g.phase === 'da' || g.phase === 'wartet') this.wechsle(g, 'geht', regeln.gehtMs);
    else if (g.phase === 'haelt') this.isstAuf(g);
    else this.verschwinde(g);
  }

  private isstAuf(g: Gast): void {
    this.punkte += regeln.punkte.aufgegessen;
    this.mampfe(g);
    this.ereignisse.push({ art: 'aufgegessen', gast: g, punkte: regeln.punkte.aufgegessen });
  }

  private mampfe(g: Gast): void {
    const lang = dauer(regeln.mampftMs, this.tempo, regeln.mampftMindestensMs);
    this.wechsle(g, 'mampft', lang);
    this.verschnaufe();
    if (g.wer === 'brownie') this.lassWiederkommen(g, lang);
  }

  /** Brownie kann es nicht lassen: Oft schaut sie gleich im Loch daneben wieder heraus. */
  private lassWiederkommen(g: Gast, abMs: number): void {
    if (!this.schautWer && this.liste.brownieGeht(g.taste)) this.pause = abMs + dauer(G.brownie.nachbarPauseMs, this.tempo);
  }

  private verschwinde(g: Gast): void {
    this.gaeste = this.gaeste.filter((x) => x !== g);
    if (g.phase !== 'geht') return;
    this.verschnaufe();
    if (g.wer === 'brownie') this.lassWiederkommen(g, 0);
    if (g.wer !== 'roboter' && !g.gefuettert) {
      this.verpasst++;
      this.serie = 0;
      this.anpassung = passeAn(this.anpassung, 'verpasst');
      this.merkeFehler(g.taste);
      this.ereignisse.push({ art: 'verpasst', gast: g });
    }
  }

  private ladeEin(): void {
    const frei = this.satz.tasten.filter((t) => this.schutz.erlaubt(t) && !this.gaeste.some((g) => g.taste === t));
    const stand = vereine(this.vorwissen, this.stand);
    const da = this.gaeste.map((g) => g.wer);
    const einladung = this.liste.naechster({ zeit: this.zeit, frei, da, stand, gehalten: this.gehalten });
    if (!einladung) return;
    const { wer, taste, halten } = einladung;
    const bleibt = dauer(G[wer].bleibtMs, this.tempo, G[wer].mindestensMs);
    const mitNase = wer === 'muffin' && this.zufall() < G.muffin.naseChance;
    const gast: Gast = { nr: ++this.nr, wer, taste, phase: 'da', alter: 0, rest: bleibt, bleibt };
    if (halten) Object.assign(gast, { phase: 'wartet', rest: Z.wartetMs, blatt: 1 });
    else if (mitNase) Object.assign(gast, { phase: 'nase', rest: dauer(G.muffin.naseMs, this.tempo) });
    this.gaeste.push(gast);
    this.schutz.eingeladen(taste);
    this.ereignisse.push({ art: 'auftauchen', gast });
  }

  private wechsle(g: Gast, phase: Gast['phase'], rest: number): void {
    g.phase = phase;
    g.rest = rest;
  }

  private verschnaufe(): void {
    this.pause = dauer(this.gehalten ? Z.pauseMs : regeln.pauseMs, this.tempo);
  }

  private merkeFehler(taste: Taste): void {
    this.stand[taste].fehler++;
    this.buchstaben.zeige(taste, this.zeit);
  }
}
