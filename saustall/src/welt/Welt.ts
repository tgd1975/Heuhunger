import { Seite } from './Seite';
import type { Spielfigur } from './Spielfigur';
import type { Eingaben, Ereignis, Leveldaten, Spielart, Urteil, Wer } from './typen';
import { WERTE } from './werte';
import { tagespunkte, vorne } from './Woche';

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

  /** `wer`: eine Figur allein, oder zwei, erst die links sitzt. Zu zweit gegeneinander, wenn nichts anderes gesagt ist. */
  constructor(
    readonly level: Leveldaten,
    readonly wer: Wer[],
    readonly art: Spielart = wer.length > 1 ? 'gegeneinander' : 'allein',
  ) {
    // Gegeneinander hat jede Figur ihre Seite, sonst teilen sich alle eine.
    const reviere = art === 'gegeneinander' ? wer.map((w) => [w]) : [wer];
    this.seiten = reviere.map((r, i) => new Seite(level, art, r, i === 1, (e) => this.hoere(e)));
  }

  get figuren(): Spielfigur[] {
    return this.seiten.flatMap((s) => s.figuren);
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
    for (const s of this.seiten) s.schritt(this.zeit, eingaben);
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

  /** Gegeneinander: wer gewonnen hat. Bei Gleichstand, allein und miteinander niemand. */
  get sieger(): Wer | undefined {
    return this.art === 'gegeneinander' ? vorne(tagespunkte(this)) : undefined;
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
    if (this.art !== 'gegeneinander' || e.art !== 'stapel' || e.anzahl < duell.ab || this.phase !== 'regnet') return;
    const drueben = this.seiten.find((s) => s.figuren[0].wer !== e.wer);
    if (!drueben) return;
    const anzahl = e.anzahl - duell.weniger;
    drueben.bekommt(anzahl, this.zeit);
    this.melde({ art: 'schickt', von: e.wer, anzahl });
  }
}
