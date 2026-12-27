import { Ablauf } from './Ablauf';
import { Beute } from './Beute';
import { Blasenbad } from './Blasenbad';
import { Karte } from './Karte';
import { Lurch } from './Lurch';
import { Spielfigur } from './Spielfigur';
import { NICHTS, type Eingaben, type Ereignis, type Leveldaten, type Wer, type Zufall } from './typen';
import { WERTE } from './werte';
import { ZuZweit } from './ZuZweit';

/** Ein Level in Bewegung. Reine Regeln: kein Bild, kein Ton, und Zufall nur von außen. */
export class Welt {
  readonly karte: Karte;
  readonly figuren: Spielfigur[];
  readonly gegner: Lurch[];
  readonly bad: Blasenbad;
  readonly beute: Beute;
  readonly zuZweit: ZuZweit;
  readonly ablauf: Ablauf;
  readonly punkte: Record<Wer, number>;
  /** Schritte seit Beginn */
  zeit = 0;
  private ereignisse: Ereignis[] = [];

  constructor(level: Leveldaten, wer: Wer[], readonly zufall: Zufall, punkte: Partial<Record<Wer, number>> = {}) {
    this.karte = new Karte(level);
    this.punkte = { muffin: 0, brownie: 0, ...punkte };
    this.figuren = wer.map((w) => new Spielfigur(w, this.karte.start(w)));
    this.gegner = this.karte.gegner().map((g, i) => new Lurch(i, g.art, g.x, g.y, zufall));
    this.bad = new Blasenbad(this);
    this.beute = new Beute(this);
    this.zuZweit = new ZuZweit(this);
    this.ablauf = new Ablauf(this);
  }

  get summe(): number {
    return this.punkte.muffin + this.punkte.brownie;
  }

  figur(wer: Wer): Spielfigur | undefined {
    return this.figuren.find((f) => f.wer === wer);
  }

  melde = (e: Ereignis): void => void this.ereignisse.push(e);

  nimmEreignisse(): Ereignis[] {
    const liste = this.ereignisse;
    this.ereignisse = [];
    return liste;
  }

  gutschreibe(wer: Wer, punkte: number): void {
    this.punkte[wer] += punkte;
  }

  /** Eine Sechzigstelsekunde. */
  schritt(eingaben: Eingaben): void {
    if (this.ablauf.phase === 'geschafft' || this.ablauf.phase === 'gescheitert') return;
    this.zeit++;
    for (const f of this.figuren) this.bewegeFigur(f, eingaben);
    this.bad.schritt();
    for (const g of this.gegner) if (!g.gefangen) g.schritt(this.karte, this.naechste(g.x, g.y));
    this.beute.schritt();
    for (const f of this.figuren) {
      if (f.zustand === 'frei') this.beute.greife(f);
      if (f.verletzlich && this.istErwischt(f)) this.erwische(f);
    }
    this.zuZweit.schritt();
    this.ablauf.schritt();
  }

  /** Nach dem Auswickeln darf niemand in einer Mauer stecken: ans nächste freie Plätzchen, am liebsten nach oben. */
  loeseAusMauer(f: Spielfigur): void {
    for (let weit = 0; weit < 40; weit++) {
      const frei = [[0, -weit], [-weit, 0], [weit, 0], [0, weit]].find(([dx, dy]) => !this.karte.verbaut(f.x + dx, f.y + dy, f.halb, f.hoehe));
      if (!frei) continue;
      f.x += frei[0];
      f.y += frei[1];
      return;
    }
  }

  private bewegeFigur(f: Spielfigur, eingaben: Eingaben): void {
    const e = eingaben[f.wer] ?? NICHTS;
    f.zaehle();
    if (f.zustand === 'huelle') return this.zuZweit.strample(f, e);
    if (f.zustand === 'purzelt') return this.purzle(f);
    if (f.zustand !== 'frei') return;
    f.steuere(e, this.karte, this.melde);
    if (e.neu.niesen) f.niespuffer = WERTE.figur.niesPuffer;
    if (f.niespuffer > 0 && f.niespause === 0) this.bad.niese(f);
    this.bad.stosse(f, e);
  }

  private naechste(x: number, y: number): Spielfigur | undefined {
    return this.figuren.filter((f) => f.spielt).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  }

  private istErwischt(f: Spielfigur): boolean {
    const { seite, hoehe } = WERTE.gegner.beruehrung;
    if (this.ablauf.roboter?.beruehrt(f)) return true;
    return this.gegner.some((g) => !g.gefangen && Math.abs(g.x - f.x) < seite && Math.abs(g.y - g.hoehe / 2 - f.mitteY) < hoehe);
  }

  private erwische(f: Spielfigur): void {
    if (this.ablauf.roboter?.beruehrt(f)) this.ablauf.schickRoboterWeg();
    f.herzen--;
    f.setze('purzelt');
    this.melde({ art: 'erwischt', wer: f.wer, x: f.x, y: f.y, herzen: f.herzen });
  }

  private purzle(f: Spielfigur): void {
    if (f.uhr < WERTE.herzen.purzelZeit) return;
    if (f.herzen > 0) {
      f.kehreHeim();
      this.melde({ art: 'zurueck', wer: f.wer, x: f.x, y: f.y });
    } else {
      f.setze('draussen');
      this.melde({ art: 'draussen', wer: f.wer });
    }
  }
}
