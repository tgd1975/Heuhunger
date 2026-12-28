import type * as Phaser from 'phaser';
import type { Wer } from '../../../gemeinsam/figuren/wer';
import { geraeusch } from '../../../gemeinsam/ton';
import { ANSICHT, EBENE, OBEN } from '../ansicht';
import { AUFTRITTE, type Nummer } from '../auftritte';
import { blasenbild, figurbild, gegnerbild, koenigsbild, oberbild, type Figurpose, type Koenigspose, type Oberpose } from '../grafik';
import { texte } from '../texte';
import { klebeplatz } from '../welt/gegner/Grosser';
import { FELD, WERTE } from '../welt/werte';
import { Effekte } from './Effekte';

type Bild = Phaser.GameObjects.Sprite;
export type Boss = 'sockenkoenig' | 'oberlurch';

interface Darsteller {
  wer: Wer;
  bild: Bild;
  /** Von hier aus schaut er zum Boss: 1 nach rechts, -1 nach links */
  blick: 1 | -1;
  x: number;
  radius: number;
  blasen: Bild[];
}

const { boss: MITTE, figur: PLAETZE, boden: BODEN } = AUFTRITTE.orte;
const { groessen, rollTempo } = WERTE.oberlurch;
const PLATZZAHL = WERTE.grosse.plaetze.anzahl;
/** Höhe der Bretter, auf die man vor dem Oberlurch flüchtet: Zeile 16 in seinem Level */
const BRETT = 16 * FELD;

const NIESEN = { ab: 24, takt: 26, pose: 13, flug: 18 };
const TREFFER = 46;
const HEIM = { fang: 150, ab: 200, an: 262 };

const anteil = (t: number, von: number, bis: number): number => Math.min(1, Math.max(0, (t - von) / (bis - von)));
const mische = (a: number, b: number, q: number): number => a + (b - a) * q;
/** Höhe eines Sprungs, 0 am Anfang und am Ende */
const bogen = (q: number, hoch: number): number => 4 * hoch * q * (1 - q);

/**
 * Spielt vor einem Boss vor, was gleich zu tun ist. Jede Nummer hängt nur an ihrer Uhr,
 * deshalb kann man jederzeit weiterblättern, und die letzte läuft im Kreis.
 */
export class Vorfuehrung {
  private readonly darsteller: Darsteller[];
  private readonly bossbild: Bild;
  private readonly kleine: Bild[];
  private readonly effekte: Effekte;
  private readonly stift: Phaser.GameObjects.Graphics;
  private nummer: Nummer = 'kommt';
  private uhr = 0;
  private zeit = 0;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly boss: Boss,
    wer: Wer[],
  ) {
    this.effekte = new Effekte(szene);
    this.stift = szene.add.graphics().setDepth(EBENE.schatten);
    this.bossbild = szene.add.sprite(0, 0, boss === 'oberlurch' ? 'hatschi-oberlurch-0' : 'hatschi-sockenkoenig').setDepth(EBENE.gegner);
    this.kleine = boss === 'oberlurch' ? [0, 1].map(() => szene.add.sprite(0, 0, 'hatschi-lurch').setOrigin(0.5, 1).setDepth(EBENE.gegner + 1)) : [];
    const jeder = wer.length > 1 ? 4 : 6;
    this.darsteller = wer.map((w, i) => {
      const { radius } = WERTE.blase[WERTE.figur[w].blase as 'klein' | 'gross'];
      const blasen = Array.from({ length: jeder }, () => szene.add.sprite(0, 0, `hatschi-blase-${blasenbild(radius)}`).setDepth(EBENE.blasen));
      const bild = szene.add.sprite(0, 0, `hatschi-${w}`).setOrigin(0.5, 1).setDepth(EBENE.figuren);
      return { wer: w, bild, blick: i ? -1 : 1, x: PLAETZE[i], radius, blasen };
    });
    this.beginne('kommt');
  }

  beginne(nummer: Nummer): void {
    this.nummer = nummer;
    this.uhr = 0;
    this.stelleAuf();
  }

  get vorbei(): boolean {
    return this.uhr >= AUFTRITTE.dauer[this.nummer];
  }

  /** Ein Sechzigstel einer Sekunde */
  schritt(): void {
    this.uhr++;
    this.zeit++;
    this.stelleAuf();
    this[this.nummer]();
    this.effekte.zeichne();
  }

  /** Grundstellung, die Nummern ändern daran nur, was sie brauchen. */
  private stelleAuf(): void {
    this.zeigeBoss(this.wechsel('geht', 'geht2', 14));
    this.stift.clear();
    for (const k of this.kleine) k.setVisible(false).setAngle(0);
    for (const d of this.darsteller) {
      this.stelle(d, d.x, BODEN, 'stehen');
      for (const b of d.blasen) b.setVisible(false);
    }
  }

  // --- Nummern -----------------------------------------------------------------------

  /** Er fällt von oben herein, und alle hüpfen vom Aufprall. */
  private kommt(): void {
    const q = anteil(this.uhr, 10, 46);
    if (q < 1) this.zeigeBoss('springt', { y: mische(-10, BODEN, q * q) });
    else if (this.uhr < 80) this.zeigeBoss('landet');
    else if (this.uhr < 200) this.zeigeBoss(this.wechsel('freut', 'freut2', 14));
    this.bei(46, () => this.stampfe(MITTE));
    const h = anteil(this.uhr, 46, 74);
    if (h > 0 && h < 1) for (const d of this.darsteller) this.stelle(d, d.x, BODEN - bogen(h, 12), h < 0.5 ? 'springen' : 'fallen');
  }

  /** Eine Blase nach der anderen bleibt an ihm kleben. */
  private klebt(): void {
    for (const d of this.darsteller) {
      d.blasen.forEach((bild, k) => {
        const ab = NIESEN.ab + k * NIESEN.takt;
        const da = ab + NIESEN.flug;
        if (this.uhr >= ab && this.uhr < ab + NIESEN.pose) this.stelle(d, d.x, BODEN, 'niesen');
        this.bei(ab, () => geraeusch(`nieser_${d.wer}`));
        this.bei(da, () => geraeusch('blase_klebt'));
        if (this.uhr < ab) return;
        const q = 1 - (1 - anteil(this.uhr, ab, da)) ** 2;
        const ziel = this.platz(d, k);
        this.zeigeBlase(bild, mische(d.x + d.blick * 12, ziel.x, q), mische(BODEN - 8, ziel.y, q), 0.4 + 0.6 * q);
      });
    }
  }

  /** Hineinspringen: Alle platzen der Reihe nach, und er ist benommen. */
  private platzt(): void {
    const { uhr } = this;
    if (uhr >= TREFFER && uhr < 170) this.zeigeBoss('benommen', { dreh: Math.round(Math.sin(this.zeit * 0.2) * 2) * 2 });
    this.bei(TREFFER, () => {
      geraeusch('trifft');
      this.szene.cameras.main.shake(120, 0.006);
      this.effekte.schreibe(MITTE, BODEN - 46, '!', 0xffa080, 2);
    });
    for (const d of this.darsteller) {
      d.blasen.forEach((bild, k) => {
        const ort = this.platz(d, k);
        const knall = TREFFER + k * 4;
        if (uhr < knall) this.zeigeBlase(bild, ort.x, ort.y, 1);
        this.bei(knall, () => {
          this.effekte.platze(ort.x, ort.y, d.radius);
          geraeusch(`blase_${k + 1}`);
        });
      });
      this.springeHinein(d);
    }
  }

  /** Wie eben, nur fallen Kleine heraus. Einer wird gefangen, der andere findet heim, und der Große wächst. */
  private zerfaellt(): void {
    this.platzt();
    const { uhr } = this;
    const kleiner = uhr >= TREFFER && uhr < HEIM.an;
    if (kleiner) {
      if (uhr < 130) this.zeigeBoss('benommen', { stufe: 1, dreh: Math.round(Math.sin(this.zeit * 0.2) * 2) * 2 });
      else this.zeigeBoss(this.wechsel('geht', 'geht2', 14), { stufe: 1 });
    }
    if (!kleiner) {
      if (uhr >= HEIM.an) {
        this.zeigeBoss(uhr < HEIM.an + 40 ? 'landet' : this.wechsel('freut', 'freut2', 14));
        this.zeigeGefangenen(this.darsteller[0]);
      }
      this.bei(HEIM.an, () => {
        geraeusch('waechst');
        this.effekte.schreibe(MITTE, BODEN - 52, texte.spiel.waechst, 0xffb0a0, 1, 80);
      });
      return;
    }
    const weite = [-40, 44];
    this.kleine.forEach((bild, i) => {
      const q = anteil(uhr, TREFFER + 4, TREFFER + 46);
      const pose = q < 1 ? 'sprung' : this.wechsel('laufen', 'laufen2', 8);
      this.zeigeKleinen(bild, MITTE + weite[i] * q, mische(BODEN - 30, BODEN, q) - bogen(q, 26), pose);
    });
    const [d] = this.darsteller;
    this.bei(HEIM.fang, () => geraeusch(`nieser_${d.wer}`));
    this.bei(HEIM.fang + 12, () => geraeusch('blase_faengt'));
    if (uhr >= HEIM.fang) {
      if (uhr < HEIM.fang + NIESEN.pose) this.stelle(d, d.x, BODEN, 'niesen');
      this.zeigeGefangenen(d);
    }
    this.bei(HEIM.ab, () => {
      geraeusch('folgt');
      this.effekte.schreibe(MITTE + weite[1], BODEN - 20, '?', 0xffb0a0, 1, 40);
    });
    if (uhr >= HEIM.ab) {
      const q = anteil(uhr, HEIM.ab, HEIM.an);
      this.zeigeKleinen(this.kleine[1], MITTE + mische(weite[1], 0, q), BODEN - 18 * q, 'sprung');
    }
  }

  /** Jemand kommt näher, der König duckt sich und springt genau dorthin. Der rote Strich zeigt es, also nichts wie weg. */
  private duckt(): void {
    const { uhr } = this;
    const [d] = this.darsteller;
    const [duckt, ab, an] = [36, 86, 148];
    const nah = d.x + d.blick * 34;
    const weg = d.x - d.blick * 18;
    const q = anteil(uhr, ab, an);
    this.warne(duckt);
    if (uhr >= duckt && uhr < ab) this.zeigeBoss('duckt', { x: MITTE + this.zittern() });
    else if (q > 0 && q < 1) this.zeigeBoss('springt', { x: mische(MITTE, nah, q), y: BODEN - bogen(q, 57) });
    else if (q === 1) this.zeigeBoss(uhr < an + 45 ? 'landet' : this.wechsel('geht', 'geht2', 14), { x: nah });
    if (uhr >= duckt && uhr < an) {
      const halb = WERTE.sockenkoenig.breite / 2;
      this.stift.fillStyle(Number(ANSICHT.wirkung.warnfarbe), this.zeit % 10 < 6 ? 0.75 : 0.35).fillRect(nah - halb, BODEN - 3 + OBEN, halb * 2, 3);
    }
    this.bei(ab, () => geraeusch('schnalzt'));
    this.bei(an, () => this.stampfe(nah));
    const [hin, zurueck] = [anteil(uhr, 2, 30), anteil(uhr, 60, 100)];
    const laeuft = this.wechsel<Figurpose>('laufen', 'laufen2', 5);
    if (zurueck > 0) this.stelle(d, mische(nah, weg, zurueck), BODEN, zurueck < 1 ? laeuft : 'stehen', zurueck < 1 ? -d.blick : d.blick);
    else this.stelle(d, mische(d.x, nah, hin), BODEN, hin < 1 ? laeuft : 'stehen');
  }

  /** Der Oberlurch wird rot und rollt los. Oben auf den Brettern kann nichts passieren. */
  private rollt(): void {
    const { uhr } = this;
    const ab = 66;
    const wand = FELD + groessen[0].breite / 2;
    const x = Math.max(wand, MITTE - Math.max(0, uhr - ab) * rollTempo);
    const an = ab + Math.ceil((MITTE - wand) / rollTempo);
    this.warne(1);
    if (uhr < ab) this.zeigeBoss('plustert', { x: MITTE + this.zittern() });
    else if (uhr < an) this.zeigeBoss('rollt', { x, dreh: -Math.floor(this.zeit / 4) * 45 });
    else this.zeigeBoss(uhr < an + 50 ? 'landet' : this.wechsel('geht', 'geht2', 14), { x, blick: 1 });
    this.bei(ab, () => geraeusch('schnalzt'));
    this.bei(an, () => this.stampfe(x));
    for (const d of this.darsteller) {
      const q = anteil(uhr, 30, 60);
      this.bei(30, () => geraeusch('sprung'));
      this.stelle(d, d.x, mische(BODEN, BRETT, q) - bogen(q, 16), q === 0 || q === 1 ? 'stehen' : q < 0.7 ? 'springen' : 'fallen');
    }
  }

  // --- Bausteine ---------------------------------------------------------------------

  /** Genau einmal je Durchgang der Nummer */
  private bei(t: number, tue: () => void): void {
    if (this.uhr === t) tue();
  }

  private wechsel<T>(a: T, b: T, takt: number): T {
    return Math.floor(this.zeit / takt) % 2 ? b : a;
  }

  private zittern(): number {
    return this.zeit % 4 < 2 ? 1 : 0;
  }

  private warne(t: number): void {
    this.bei(t, () => {
      geraeusch('warnt');
      this.effekte.schreibe(MITTE, BODEN - 52, '!', 0xff8870, 1, 30);
    });
  }

  private stampfe(x: number): void {
    for (const seite of [-1, 1] as const) this.effekte.spritze(x + seite * 16, BODEN - 3, 8, 3, seite);
    this.szene.cameras.main.shake(160, 0.007);
    geraeusch('stampft');
  }

  /** Anlauf, Sprung in die Blasen, und im Bogen wieder zurück */
  private springeHinein(d: Darsteller): void {
    const { uhr } = this;
    const absprung = d.x + d.blick * 16;
    const ziel = MITTE - d.blick * 26;
    const [lauf, sprung, zurueck] = [anteil(uhr, 8, 22), anteil(uhr, 22, TREFFER), anteil(uhr, TREFFER, TREFFER + 34)];
    if (lauf > 0 && lauf < 1) this.stelle(d, mische(d.x, absprung, lauf), BODEN, this.wechsel('laufen', 'laufen2', 5));
    else if (sprung > 0 && sprung < 1) this.stelle(d, mische(absprung, ziel, sprung), BODEN - 26 * Math.sin((sprung * Math.PI) / 2), 'springen');
    else if (zurueck > 0 && zurueck < 1) this.stelle(d, mische(ziel, d.x, zurueck), BODEN - 26 * (1 - zurueck) - bogen(zurueck, 18), 'fallen');
    else if (zurueck === 1 && uhr < 170) this.stelle(d, d.x, BODEN, this.wechsel('jubel', 'haube', 14));
  }

  private platz(d: Darsteller, k: number): { x: number; y: number } {
    const { breite, hoehe } = this.boss === 'oberlurch' ? groessen[0] : WERTE.sockenkoenig;
    return klebeplatz({ x: MITTE, y: BODEN, halb: breite / 2, hoehe }, d.blick > 0 ? k : PLATZZAHL - 1 - k, d.radius);
  }

  private stelle(d: Darsteller, x: number, y: number, pose: Figurpose, blick: number = d.blick): void {
    d.bild.setFrame(figurbild(pose)).setFlipX(blick < 0).setPosition(Math.round(x), Math.round(y) + OBEN);
  }

  private zeigeBlase(bild: Bild, x: number, y: number, gross: number): void {
    bild.setVisible(true).setFrame(Math.floor(this.zeit / 9) % 4).setScale(gross).setPosition(Math.round(x), Math.round(y) + OBEN);
  }

  private zeigeKleinen(bild: Bild, x: number, y: number, pose: 'laufen' | 'laufen2' | 'sprung'): void {
    bild.setVisible(true).setOrigin(0.5, 1).setFrame(gegnerbild(pose)).setPosition(Math.round(x), Math.round(y) + OBEN);
  }

  /** Der erste Kleine steckt in einer Blase und steigt langsam auf. */
  private zeigeGefangenen(d: Darsteller): void {
    const [bild, blase] = [this.kleine[0], d.blasen[0]];
    const q = anteil(this.uhr, HEIM.fang, HEIM.fang + 12);
    const [x, y] = [mische(d.x + 12, MITTE - 40, q), BODEN - 8 - Math.max(0, this.uhr - HEIM.fang - 12) * 0.25];
    this.zeigeBlase(blase, x, y, 0.4 + 0.6 * q);
    if (q < 1) return;
    bild.setVisible(true).setOrigin(0.5, 0.64).setFrame(gegnerbild(this.wechsel('gefangen', 'gefangen2', 10))).setPosition(Math.round(x), Math.round(y) + OBEN);
  }

  private zeigeBoss(pose: Koenigspose | Oberpose, { x = MITTE, y = BODEN, dreh = 0, stufe = 0, blick = -1 } = {}): void {
    const bild = this.bossbild;
    if (this.boss === 'oberlurch') bild.setTexture(`hatschi-oberlurch-${stufe}`, oberbild(pose as Oberpose));
    else bild.setFrame(koenigsbild(pose as Koenigspose));
    // Beim Rollen dreht er sich um seine Mitte, sonst steht er auf den Füßen.
    const mitte = pose === 'rollt' ? groessen[stufe].hoehe / 2 : 0;
    bild.setOrigin(0.5, 1 - mitte / bild.height).setAngle(dreh).setFlipX(blick < 0);
    bild.setPosition(Math.round(x), Math.round(y - mitte) + OBEN + 1);
  }
}
