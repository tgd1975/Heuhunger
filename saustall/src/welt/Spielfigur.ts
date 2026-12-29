import type { Ding } from './Ding';
import { NICHTS, type Eingabe, type Korbding, type Wer } from './typen';
import { WERTE } from './werte';

const { figur: F, korb: K, kippen, maennchen, zimmer } = WERTE;

/** Muffin oder Brownie mit Korb am Rücken. x ist die Mitte, y die Fußlinie. */
export class Spielfigur {
  y = zimmer.boden;
  vx = 0;
  vy = 0;
  amBoden = true;
  /** Bückt sich zum Aufheben. Muffin kriecht dabei weiter. */
  tief = false;
  /** Schritte, die sie schon still steht */
  steht = 0;
  /** So lange wirkt das letzte Leckerli noch. */
  flott = 0;
  /** Was im Korb liegt, das Oberste zuletzt */
  readonly korb: Korbding[] = [];
  /** Schritte, bis sie wieder etwas aufheben kann */
  bueckt = 0;
  /** So lange sitzt der Schreck, und nichts lässt sich steuern. */
  schreck = 0;
  /** So lange wirft sie nach dem Umkippen nichts mehr um. */
  schutz = 0;
  private gedrueckt = 0;
  /** Höhe der Korböffnung vor diesem Schritt */
  private fangVorher = zimmer.boden;

  constructor(
    readonly wer: Wer,
    public x: number,
    public blick: 1 | -1,
    readonly von: number,
    readonly bis: number,
  ) {}

  get voll(): boolean {
    return this.korb.length >= K.platz;
  }

  /** Nach einem Leckerli und kurz nach dem Umkippen wirft sie nichts um. */
  get sicher(): boolean {
    return this.schutz > 0 || this.flott > 0;
  }

  /** Der Korb ist umgekippt. */
  erschrick(): void {
    this.schreck = kippen.schreck;
    this.schutz = kippen.schreck + kippen.schutz;
    this.vx = this.gedrueckt = this.bueckt = this.steht = 0;
  }

  get maennchen(): boolean {
    return this.wer === 'brownie' && this.amBoden && !this.tief && this.steht >= maennchen.nach;
  }

  /** Höhe, auf der das nächste Ding im Korb landet */
  get fangY(): number {
    return this.y - K.hoehe - this.korb.length * K.jeDing + (this.tief ? K.tiefer : 0) - (this.maennchen ? maennchen.hoeher : 0);
  }

  /** Ist das Ding gerade auf Höhe der Korböffnung, oder ist die eben an ihm vorbeigezogen, etwa beim Aufrichten? */
  faengt(d: Ding): boolean {
    if (!d.inDerLuft || d.sperre || d.vy <= 0 || Math.abs(d.x - this.x) > K.halb) return false;
    const y = d.y - this.fangY;
    if (y > K.fensterUnten) return d.y - d.vy - this.fangVorher < -K.fensterOben;
    return y >= -K.fensterOben;
  }

  /** Berührt das Ding irgendwo, vom Boden bis oben auf den Stapel. */
  beruehrt(d: Ding): boolean {
    return d.lage !== 'wackelt' && !d.sperre && Math.abs(d.x - this.x) <= F.koerperHalb && d.y >= this.fangY - K.fensterOben && d.y <= this.y + 2;
  }

  /** Liefert, ob sie gerade abspringt oder landet. */
  schritt(eingabe: Eingabe): 'springt' | 'landet' | undefined {
    this.fangVorher = this.fangY;
    const e = this.schreck > 0 ? NICHTS : eingabe;
    if (this.schreck > 0) this.schreck--;
    if (this.schutz > 0) this.schutz--;
    if (this.flott > 0) this.flott--;
    if (this.bueckt > 0) this.bueckt--;
    this.gedrueckt = e.neu.sprung ? F.sprungPuffer : Math.max(0, this.gedrueckt - 1);
    this.tief = this.amBoden && e.runter;
    this.laufe(Number(e.rechts) - Number(e.links));
    let was: 'springt' | 'landet' | undefined;
    if (this.amBoden && this.gedrueckt && !this.tief) {
      this.vy = -F[this.wer].sprungTempo;
      this.amBoden = false;
      this.gedrueckt = 0;
      was = 'springt';
    }
    if (!this.amBoden) {
      if (!e.sprung && this.vy < -F.kurzerSprungTempo) this.vy = -F.kurzerSprungTempo;
      this.vy += F.schwerkraft;
      this.y += this.vy;
      if (this.y >= zimmer.boden) {
        this.y = zimmer.boden;
        this.vy = 0;
        this.amBoden = true;
        was = 'landet';
      }
    }
    this.steht = this.amBoden && !this.tief && !this.schreck && Math.abs(this.vx) < 0.05 ? this.steht + 1 : 0;
    return was;
  }

  private laufe(wohin: number): void {
    const hoechstens = (this.tief ? F[this.wer].kriechTempo : F.tempo) * (this.flott ? WERTE.leckerli.schneller : 1);
    const ziel = wohin * hoechstens;
    const aendert = wohin ? F.beschleunigung : F.bremsen;
    this.vx += Math.max(-aendert, Math.min(aendert, ziel - this.vx));
    if (wohin) this.blick = wohin > 0 ? 1 : -1;
    const x = this.x + this.vx;
    this.x = Math.max(this.von, Math.min(this.bis, x));
    if (this.x !== x) this.vx = 0;
  }
}
