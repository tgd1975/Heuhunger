import { Ablauf } from './Ablauf';
import { Beute } from './Beute';
import { Blasenbad } from './blasen/Blasenbad';
import { neuerGegner } from './gegner';
import type { Gegner } from './gegner/Gegner';
import { Einrichtung } from './Einrichtung';
import { Karte } from './Karte';
import { Nachschub } from './Nachschub';
import { Spielfigur } from './Spielfigur';
import { NICHTS, type Eingaben, type Ereignis, type Leveldaten, type Wer, type Zufall } from './typen';
import { WERTE } from './werte';
import { Wirkungen } from './wirkungen/Wirkungen';
import { ZuZweit } from './ZuZweit';

/** Ein Level in Bewegung. Reine Regeln: kein Bild, kein Ton, und Zufall nur von außen. */
export class Welt {
  readonly karte: Karte;
  readonly figuren: Spielfigur[];
  readonly gegner: Gegner[];
  readonly bad: Blasenbad;
  readonly beute: Beute;
  readonly zuZweit: ZuZweit;
  readonly ablauf: Ablauf;
  readonly wirkungen: Wirkungen;
  readonly nachschub: Nachschub;
  readonly einrichtung: Einrichtung;
  /** Gesammelte Buchstaben von HEU */
  readonly buchstaben: Set<string>;
  readonly punkte: Record<Wer, number>;
  /** Schritte seit Beginn */
  zeit = 0;
  private ereignisse: Ereignis[] = [];
  private nummer = 100;

  constructor(level: Leveldaten, wer: Wer[], readonly zufall: Zufall, punkte: Partial<Record<Wer, number>> = {}, buchstaben: Iterable<string> = []) {
    this.karte = new Karte(level);
    this.punkte = { muffin: 0, brownie: 0, ...punkte };
    this.figuren = wer.map((w) => new Spielfigur(w, this.karte.start(w)));
    this.gegner = this.karte.gegner().map((g, i) => neuerGegner(i, g, zufall, wer.length > 1));
    this.bad = new Blasenbad(this);
    this.beute = new Beute(this);
    this.zuZweit = new ZuZweit(this);
    this.ablauf = new Ablauf(this);
    this.wirkungen = new Wirkungen(this);
    this.nachschub = new Nachschub(this);
    this.einrichtung = new Einrichtung(this);
    this.buchstaben = new Set(buchstaben);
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

  naechsteNummer(): number {
    return ++this.nummer;
  }

  /** Etwas ist weitergegangen, die Hilfsblase kann warten. */
  fortschritt(): void {
    this.nachschub.ohneFortschritt = 0;
  }

  /** Eine Sechzigstelsekunde. */
  schritt(eingaben: Eingaben): void {
    if (this.ablauf.phase === 'geschafft' || this.ablauf.phase === 'gescheitert') return;
    this.zeit++;
    for (const f of this.figuren) this.bewegeFigur(f, eingaben);
    this.einrichtung.schritt();
    this.bad.schritt();
    this.wirkungen.schritt();
    for (const g of [...this.gegner]) if (!g.gefangen) g.schritt(this, this.naechste(g.x, g.y));
    this.beute.schritt();
    for (const f of this.figuren) {
      if (f.zustand === 'frei') this.beute.greife(f);
      if (f.verletzlich && this.istErwischt(f)) this.erwische(f);
    }
    this.zuZweit.schritt();
    this.nachschub.schritt();
    this.ablauf.schritt();
  }

  /** Schiebt eine Figur zur Seite, aber nicht in eine Mauer. */
  schiebe(f: Spielfigur, weit: number): void {
    if (!this.karte.verbaut(f.x + weit, f.y, f.halb, f.hoehe)) f.x += weit;
  }

  /** Nach dem Auswickeln darf niemand in einer Mauer stecken: ans nächste freie Plätzchen, am liebsten nach oben. */
  loeseAusMauer(f: Spielfigur): void {
    for (let weit = 0; weit < 40; weit++) {
      const frei = [[0, -weit], [-weit, 0], [weit, 0], [0, weit]].find(([dx, dy]) => f.y + dy >= f.hoehe && !this.karte.verbaut(f.x + dx, f.y + dy, f.halb, f.hoehe));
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
    if (this.ablauf.roboter?.beruehrt(f)) return true;
    return this.gegner.some((g) => !g.gefangen && g.beruehrt(f));
  }

  private erwische(f: Spielfigur): void {
    if (this.ablauf.roboter?.beruehrt(f)) this.ablauf.schickRoboterWeg();
    if (f.ente) {
      f.ente = false;
      f.unverwundbar = WERTE.fundstuecke.ente.schonzeit;
      this.melde({ art: 'ente', wer: f.wer, x: f.x, y: f.y });
      return;
    }
    f.herzen--;
    for (const g of this.gegner) g.freut();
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
