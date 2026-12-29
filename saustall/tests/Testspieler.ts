import type { Ding } from '../src/welt/Ding';
import type { Moebel } from '../src/welt/Moebel';
import type { Seite } from '../src/welt/Seite';
import type { Spielfigur } from '../src/welt/Spielfigur';
import { Polster } from '../src/welt/stoerer/Polster';
import { Sauger } from '../src/welt/stoerer/Sauger';
import { NICHTS, type Eingabe } from '../src/welt/typen';
import { DINGE, sorteVon, WERTE } from '../src/welt/werte';

const { figur: F, fall, zimmer, korb, polster: P, sauger: S } = WERTE;

/** So weit vor dem Saugroboter springt er ab: in diesen Schritten ist die Figur hoch genug. */
const ABSPRUNG = S.halb + S.tempo * 9;
/** So nah am Saugroboter bleibt er stehen und wartet, statt ihm davonzulaufen. */
const WARTEN = 70;
/** So breit ist links und rechts vom Polster Gefahr, mit etwas Luft. */
const NEBEN = P.halb + P.figurHalb + 3;

interface Vorhaben {
  x: number;
  tu?: boolean;
  bueck?: boolean;
}

/**
 * Spielt über dieselben Eingaben wie ein Mensch: fangen, aufheben, einräumen. `traege` sind Schritte zwischen zwei Entscheidungen.
 * Miteinander lässt er der anderen Figur, was näher bei ihr herunterkommt. Vor Störenfrieden weicht er jeden Schritt aus,
 * die sieht man lang vorher.
 */
export class Testspieler {
  private vorhaben: Vorhaben = { x: 0 };
  private uhr = 0;
  private gedrueckt = 0;
  /** Ist er gerade über den Saugroboter unterwegs? */
  private huepft = false;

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
    const { tu, bueck } = this.vorhaben;
    const x = this.weicheAus(this.vorhaben.x);
    const weg = x - figur.x;
    const da = Math.abs(weg) <= 3;
    this.gedrueckt = Math.max(0, this.gedrueckt - 1);
    const druecke = !!tu && da && x === this.vorhaben.x && !this.gedrueckt;
    if (druecke) this.gedrueckt = 12;
    const e = { ...NICHTS, links: !da && weg < 0, rechts: !da && weg > 0, runter: !!bueck && Math.abs(weg) < 14, neu: { sprung: false, tun: druecke } };
    return this.huepfe(e);
  }

  /** Abstand zum Saugroboter in seiner Fahrtrichtung. Kommt er auf die Figur zu, ist er positiv. */
  private sauger(): number[] {
    return this.seite.stoerer.filter((s) => s instanceof Sauger && s.unterwegs).map((s) => (this.figur.x - s.x) * (s as Sauger).richtung);
  }

  /** Kommt der Saugroboter, bleibt er stehen und springt rechtzeitig. Gehalten wird bis zur Landung. */
  private huepfe(e: Eingabe): Eingabe {
    const { figur } = this;
    const nah = this.sauger().filter((d) => d > -S.halb - 2 && d < WARTEN);
    const ab = figur.amBoden && nah.some((d) => d <= ABSPRUNG);
    if (figur.amBoden) this.huepft = ab;
    if (!nah.length && !this.huepft) return e;
    return { ...e, links: false, rechts: false, runter: false, sprung: this.huepft, neu: { ...e.neu, sprung: ab } };
  }

  /** Bleibt nicht unter einem Polster und läuft auch nicht unter einem tiefen durch. */
  private weicheAus(ziel: number): number {
    const { figur } = this;
    let x = ziel;
    for (const p of this.seite.stoerer.filter((s) => s instanceof Polster)) {
      const [l, r] = [p.x - NEBEN, p.x + NEBEN];
      /** Schritte, bis er auf Höhe des Korbs ist */
      const zeit = Math.max(0, P.vorwarnung - p.zeit) + Math.max(0, figur.y - korb.hoehe - figur.korb.length * korb.jeDing - p.y) / P.tempo;
      if (figur.x > l && figur.x < r) {
        if (zeit > 60) continue;
        const linksFrei = l >= figur.von;
        if (linksFrei && (figur.x - l < r - figur.x || r > figur.bis)) x = l;
        else x = r;
      } else if (figur.x <= l ? x > l && this.laufzeit(figur.x, r) > zeit : x < r && this.laufzeit(figur.x, l) > zeit) x = figur.x <= l ? Math.min(x, l) : Math.max(x, r);
    }
    return x;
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
    // Sitzt jemand darauf, lohnt der Weg nicht.
    return oben ? this.seite.moebel.find((m) => m.nimmt === sorteVon(oben.was) && !this.seite.gesperrt(m.art)) : undefined;
  }

  private laufzeit(von: number, bis: number): number {
    return Math.abs(bis - von) / F.tempo + 5;
  }

  /** Schritte, bis es auf Korbhöhe ist */
  private dauertNoch(d: Ding): number {
    const warte = d.lage === 'wackelt' ? fall.wackelt - d.zeit : 0;
    // Einen Ballon sieht man an, dass er sich Zeit lässt.
    const tempo = d.lage === 'faellt' ? d.vy || 0.8 : DINGE[d.was].fall === 'schwebt' ? fall.schwebt.tempo : 0.9;
    return warte + (Math.min(zimmer.boden, this.figur.fangY) - d.y) / tempo;
  }
}
