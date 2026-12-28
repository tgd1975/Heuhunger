import type { Karte, Ort } from './Karte';
import { bewegeX, bewegeY, laufeUm, type Koerper } from './koerper';
import type { Eingabe, Ereignis, Fundstueck, Wer } from './typen';
import { WERTE } from './werte';

const W = WERTE.figur;

/** frei: spielt mit. huelle: steckt in einer Blase. purzelt: gerade erwischt. draussen: keine Herzen mehr. */
export type Zustand = 'frei' | 'huelle' | 'purzelt' | 'draussen';

/** Muffin oder Brownie: laufen, springen, kriechen. Blasen und Gegner kennt die Figur nicht. */
export class Spielfigur implements Koerper {
  x: number;
  y: number;
  vx = 0;
  vy = 0;
  readonly halb = W.breite / 2;
  hoehe = W.hoehe;
  amBoden = true;
  blick: 1 | -1;
  kriecht = false;
  zustand: Zustand = 'frei';
  /** Schritte im jetzigen Zustand */
  uhr = 0;
  herzen = WERTE.herzen.jeLevel;
  unverwundbar = 0;
  wickelschutz = 0;
  /** Drücke, um sich aus der Hülle zu befreien */
  gestrampelt = 0;
  /** Schritte, die Shampoo und Schwamm noch wirken */
  shampoo = 0;
  schwamm = 0;
  /** Die Badeente fährt mit und hält einmal den Kopf hin. */
  ente = false;
  niespause = 0;
  niespuffer = 0;
  sprungpuffer = 0;
  /** Fußhöhe vor diesem Schritt */
  fussVorher: number;
  readonly werte: (typeof W)['muffin'];
  private seitBoden = 0;
  /** Solange die Sprungtaste nach dem Absprung hält, geht es höher. */
  private steigt = false;

  constructor(
    readonly wer: Wer,
    readonly start: Ort,
  ) {
    this.werte = W[wer];
    this.x = start.x;
    this.y = this.fussVorher = start.y;
    this.blick = start.x < 160 ? 1 : -1;
  }

  get spielt(): boolean {
    return this.zustand === 'frei' || this.zustand === 'huelle';
  }

  get verletzlich(): boolean {
    return this.zustand === 'frei' && this.unverwundbar === 0;
  }

  get mitteY(): number {
    return this.y - this.hoehe / 2;
  }

  finde(was: Fundstueck): void {
    if (was === 'ente') this.ente = true;
    else this[was] = WERTE.fundstuecke[was].zeit;
  }

  /** Hält die Sprungtaste oder hat sie gerade erst gedrückt: Dann wird gehüpft statt geplatzt. */
  willHupfen(e: Eingabe): boolean {
    return e.sprung || this.sprungpuffer > 0;
  }

  setze(zustand: Zustand): void {
    this.zustand = zustand;
    this.uhr = 0;
    this.vx = this.vy = 0;
  }

  /** Zurück an den Startplatz. */
  kehreHeim(): void {
    this.setze('frei');
    this.x = this.start.x;
    this.y = this.fussVorher = this.start.y;
    this.hoehe = W.hoehe;
    this.kriecht = false;
    this.unverwundbar = WERTE.herzen.unverwundbarZeit;
  }

  zaehle(): void {
    this.uhr++;
    for (const uhr of ['unverwundbar', 'wickelschutz', 'niespause', 'niespuffer', 'sprungpuffer', 'shampoo', 'schwamm'] as const) if (this[uhr] > 0) this[uhr]--;
  }

  steuere(e: Eingabe, karte: Karte, melde: (ereignis: Ereignis) => void): void {
    this.fussVorher = this.y;
    if (e.neu.sprung) this.sprungpuffer = W.sprungPuffer;
    this.ducke(e, karte);
    this.laufe(e);
    this.seitBoden = this.amBoden ? 0 : this.seitBoden + 1;
    if (this.sprungpuffer > 0 && this.seitBoden <= W.koyoteZeit) this.springe(karte, melde);
    if (this.steigt && !e.sprung && this.vy < -W.kurzerSprungTempo) this.vy = -W.kurzerSprungTempo;
    if (!e.sprung || this.vy >= 0) this.steigt = false;
    const stand = this.amBoden;
    this.vy = Math.min(W.fallTempo, this.vy + W.schwerkraft);
    bewegeX(this, karte);
    const tempo = this.vy;
    bewegeY(this, karte);
    if (laufeUm(this)) {
      this.fussVorher = this.y - 1;
      melde({ art: 'umlauf', wer: this.wer, x: this.x });
    }
    if (this.amBoden && !stand && tempo > 1) melde({ art: 'landet', wer: this.wer, x: this.x, y: this.y });
  }

  /** Von einer Feder hochgeschleudert. Loslassen kürzt den Flug nicht ab. */
  schleudere(tempo: number): void {
    this.vy = -tempo;
    this.amBoden = false;
    this.steigt = false;
    this.sprungpuffer = 0;
    this.seitBoden = W.koyoteZeit + 1;
    this.richteNotfallsAuf();
  }

  private richteNotfallsAuf(): void {
    this.kriecht = false;
    this.hoehe = W.hoehe;
  }

  /** Von einer Blase abstoßen. */
  hupfe(oben: number, karte: Karte): void {
    if (oben >= 0 && !karte.verbaut(this.x, oben, this.halb, this.hoehe)) this.y = Math.min(this.y, oben);
    this.vy = -this.werte.hupfTempo;
    this.steigt = true;
    this.sprungpuffer = 0;
    this.seitBoden = W.koyoteZeit + 1;
  }

  private springe(karte: Karte, melde: (ereignis: Ereignis) => void): void {
    if (this.kriecht && !this.richteAuf(karte)) return;
    this.vy = -this.werte.sprungTempo;
    this.steigt = true;
    this.sprungpuffer = 0;
    this.seitBoden = W.koyoteZeit + 1;
    melde({ art: 'springt', wer: this.wer, x: this.x, y: this.y });
  }

  /** Nur Muffin macht sich flach. Unter einer niedrigen Decke bleibt er es, auch ohne Taste. */
  private ducke(e: Eingabe, karte: Karte): void {
    if (this.wer !== 'muffin') return;
    if (e.runter && this.amBoden) {
      this.kriecht = true;
      this.hoehe = W.hoeheKriechend;
    } else if (this.kriecht && !(e.runter && this.amBoden)) this.richteAuf(karte);
  }

  private richteAuf(karte: Karte): boolean {
    if (karte.verbaut(this.x, this.y, this.halb, W.hoehe)) return false;
    this.kriecht = false;
    this.hoehe = W.hoehe;
    return true;
  }

  private laufe(e: Eingabe): void {
    const richtung = Number(e.rechts) - Number(e.links);
    const griff = this.amBoden ? 1 : W.luftAnteil;
    const ziel = richtung * (this.kriecht ? this.werte.kriechTempo : this.werte.tempo) * (this.schwamm > 0 ? WERTE.fundstuecke.schwamm.schneller : 1);
    const schub = (richtung ? W.beschleunigung : W.bremsen) * griff;
    this.vx += Math.min(schub, Math.max(-schub, ziel - this.vx));
    if (richtung) this.blick = richtung as 1 | -1;
  }
}
