import type { Ding } from '../src/welt/Ding';
import type { Moebel } from '../src/welt/Moebel';
import type { Seite } from '../src/welt/Seite';
import type { Spielfigur } from '../src/welt/Spielfigur';
import { NICHTS, type Eingabe } from '../src/welt/typen';
import { sorteVon, WERTE } from '../src/welt/werte';

const { figur: F, fall, zimmer } = WERTE;

interface Vorhaben {
  x: number;
  tu?: boolean;
  bueck?: boolean;
}

/**
 * Spielt über dieselben Eingaben wie ein Mensch: fangen, aufheben, einräumen. `traege` sind Schritte zwischen zwei Entscheidungen.
 * Miteinander lässt er der anderen Figur, was näher bei ihr herunterkommt.
 */
export class Testspieler {
  private vorhaben: Vorhaben = { x: 0 };
  private uhr = 0;
  private gedrueckt = 0;

  constructor(
    private readonly seite: Seite,
    private readonly traege = 1,
    private readonly figur: Spielfigur = seite.figuren[0],
  ) {}

  eingabe(): Eingabe {
    const { figur } = this;
    if (this.uhr-- <= 0) {
      this.vorhaben = this.plane();
      this.uhr = this.traege;
    }
    const { x, tu, bueck } = this.vorhaben;
    const weg = x - figur.x;
    const da = Math.abs(weg) <= 3;
    this.gedrueckt = Math.max(0, this.gedrueckt - 1);
    const druecke = !!tu && da && !this.gedrueckt;
    if (druecke) this.gedrueckt = 12;
    return { ...NICHTS, links: !da && weg < 0, rechts: !da && weg > 0, runter: !!bueck && Math.abs(weg) < 14, neu: { sprung: false, tun: druecke } };
  }

  private plane(): Vorhaben {
    const { figur } = this;
    const dinge = this.seite.dinge.filter((d) => this.meins(d));
    const naechstes = dinge
      .filter((d) => d.lage !== 'liegt' && (!figur.voll || d.sorte === 'leckerli'))
      .map((d) => ({ d, in: this.dauertNoch(d) }))
      .filter((k) => k.in > 0 && this.laufzeit(figur.x, k.d.x) <= k.in + 10)
      .sort((a, b) => a.in - b.in)[0];
    /** Schritte, die für einen Umweg über x übrig bleiben */
    const luft = (x: number): number => (naechstes ? naechstes.in - this.laufzeit(figur.x, x) - this.laufzeit(x, naechstes.d.x) : Infinity);
    const m = this.passend();
    if (m) {
      const x = m.x + m.b / 2;
      if (figur.voll || luft(x) > 24) return { x, tu: true };
    }
    const [liegt] = dinge.filter((d) => d.lage === 'liegt' && (!figur.voll || d.sorte === 'leckerli')).sort((a, b) => Math.abs(a.x - figur.x) - Math.abs(b.x - figur.x));
    if (liegt && luft(liegt.x) > 30) return { x: liegt.x, bueck: true };
    return { x: naechstes?.d.x ?? figur.x };
  }

  /** Ob es an dieser Figur ist, sich darum zu kümmern */
  private meins(d: Ding): boolean {
    const andere = this.seite.figuren.find((f) => f !== this.figur);
    if (!andere || (andere.voll && d.sorte !== 'leckerli')) return true;
    const [ich, sie] = [Math.abs(d.x - this.figur.x), Math.abs(d.x - andere.x)];
    return ich < sie || (ich === sie && this.figur === this.seite.figuren[0]);
  }

  /** Das Möbel für das oberste Ding im Korb */
  private passend(): Moebel | undefined {
    const oben = this.figur.korb.at(-1);
    return oben ? this.seite.moebel.find((m) => m.nimmt === sorteVon(oben.was)) : undefined;
  }

  private laufzeit(von: number, bis: number): number {
    return Math.abs(bis - von) / F.tempo + 5;
  }

  /** Schritte, bis es auf Korbhöhe ist */
  private dauertNoch(d: Ding): number {
    const warte = d.lage === 'wackelt' ? fall.wackelt - d.zeit : 0;
    const tempo = d.lage === 'faellt' ? d.vy || 0.8 : 0.9;
    return warte + (Math.min(zimmer.boden, this.figur.fangY) - d.y) / tempo;
  }
}
