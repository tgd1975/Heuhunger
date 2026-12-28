import { Seite } from './Seite';
import type { Eingaben, Ereignis, Leveldaten, Spielart, Urteil, Wer } from './typen';
import { WERTE } from './werte';

const { ablauf, duell, urteil } = WERTE;

/** Ein Tag im Kinderzimmer: ohne Bild, ohne Ton, ohne Zufall. Gleiche Eingaben, gleiches Ergebnis. */
export class Welt {
  readonly seiten: Seite[];
  zeit = 0;
  /** regnet: es kommt noch etwas. rest: letzte Sekunden. tuer: es wird kontrolliert. */
  phase: 'regnet' | 'rest' | 'tuer' = 'regnet';
  /** Schritte bis zur Kontrolle, sobald nichts mehr herunterkommt */
  uhr = ablauf.rest;
  private ereignisse: Ereignis[] = [];

  /** `wer`: eine Figur allein, oder links und rechts gegeneinander. */
  constructor(
    readonly level: Leveldaten,
    readonly wer: Wer[],
  ) {
    const art: Spielart = wer.length > 1 ? 'gegeneinander' : 'allein';
    this.seiten = wer.map((w, i) => new Seite(level, art, w, i === 1, (e) => this.hoere(e)));
  }

  /** Schritte bis zur Kontrolle, auch solange noch etwas herunterkommt */
  get restzeit(): number {
    return this.phase === 'regnet' ? Math.max(...this.seiten.map((s) => s.letztes)) - this.zeit + ablauf.rest : this.uhr;
  }

  nimmEreignisse(): Ereignis[] {
    const liste = this.ereignisse;
    this.ereignisse = [];
    return liste;
  }

  schritt(eingaben: Eingaben): void {
    if (this.phase === 'tuer') return;
    this.zeit++;
    for (const s of this.seiten) s.schritt(this.zeit, eingaben[s.wer]);
    const leer = this.seiten.every((s) => s.leer);
    if (this.phase === 'regnet' && leer) {
      this.phase = 'rest';
      this.melde({ art: 'endspurt' });
    } else if (this.phase === 'rest') this.uhr--;
    if (this.phase === 'rest' && (this.uhr <= 0 || (leer && this.seiten.every((s) => !s.rest)))) this.kontrolliere();
  }

  /** Wie das Zimmer ausschaut. Was unterm Bett liegt, sieht niemand. */
  urteil(seite: Seite): Urteil {
    if (!seite.rest) return 'blitzblank';
    return seite.rest <= seite.gefallen * urteil.naGut ? 'nagut' : 'saustall';
  }

  /** Gegeneinander: wer gewonnen hat. Bei Gleichstand und allein niemand. */
  get sieger(): Wer | undefined {
    const [a, b] = this.seiten;
    if (!b || a.punkte === b.punkte) return undefined;
    return a.punkte > b.punkte ? a.wer : b.wer;
  }

  private kontrolliere(): void {
    this.phase = 'tuer';
    this.seiten.forEach((s) => s.rechneAb());
    this.melde({ art: 'tuer' });
  }

  private melde(e: Ereignis): void {
    this.ereignisse.push(e);
  }

  /** Ein großer Stapel schickt der anderen Seite Mist hinüber. Im Endspurt nicht mehr, sonst finge das Regnen von vorn an. */
  private hoere(e: Ereignis): void {
    this.melde(e);
    if (e.art !== 'stapel' || e.anzahl < duell.ab || this.phase !== 'regnet') return;
    const drueben = this.seiten.find((s) => s.wer !== e.wer);
    if (!drueben) return;
    const anzahl = e.anzahl - duell.weniger;
    drueben.bekommt(anzahl, this.zeit);
    this.melde({ art: 'schickt', von: e.wer, anzahl });
  }
}
