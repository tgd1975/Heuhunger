import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { ANSICHT, EBENE } from '../ansicht';
import { dingbild, moebelhoch, werferbild, type Plan } from '../grafik';
import type { Moebel } from '../welt/Moebel';
import type { Seite } from '../welt/Seite';
import { Sperre } from '../welt/stoerer/Sperre';
import { texte } from '../texte';
import type { Welt } from '../welt/Welt';
import { sorteVon, WERTE } from '../welt/werte';

const PFEIL = 0xf0a83c;
const PFEILRAND = 0x4a2e1c;

interface Stueck {
  seite: Seite;
  moebel: Moebel;
  bild?: Phaser.GameObjects.Sprite;
  /** Der Zettel samt Bild darauf. Er rückt hinauf, wenn jemand auf dem Möbel sitzt. */
  schild: (Phaser.GameObjects.Graphics | Phaser.GameObjects.Image)[];
  /** Das Kind mit dem Telefon, erst da, wenn es einmal gebraucht wird */
  sitzt?: Phaser.GameObjects.Sprite;
  /** Unterkante des Pfeils */
  oben: number;
  klappert: number;
  /** Miteinander: über dem Pfeil, für wen er gilt */
  fuer?: Pixeltext;
}

/** Ein Kind oben an der Kante */
interface Kind {
  bild: Phaser.GameObjects.Sprite;
  /** Bilder, bis es geworfen hat, und bis es wieder weg ist */
  wirft: number;
  bleibt: number;
}

/** Klingelt oder sitzt gerade jemand bei diesem Möbel? */
const sperre = ({ seite, moebel }: Stueck): Sperre | undefined => seite.stoerer.find((k): k is Sperre => k instanceof Sperre && k.moebel === moebel.art);

/** Kulisse, Möbel mit Schildern, und oben die Kinder, die alles herunterwerfen. */
export class Zimmerbild {
  private readonly stuecke: Stueck[] = [];
  private readonly pfeile: Phaser.GameObjects.Graphics;
  /** Eines, bei zwei Werfern auch der Übernachtungsbesuch */
  private readonly kinder: Kind[];
  /** Gegeneinander wirft jedes Kind auf seiner Seite. */
  private readonly halb: boolean;
  /** Das Kind, dem das Zimmer gehört, telefoniert gerade unten und wirft nicht. */
  private telefoniert = false;

  constructor(
    private readonly szene: Phaser.Scene,
    welt: Welt,
  ) {
    const plan: Plan = welt.art === 'gegeneinander' ? 'halb' : 'allein';
    this.halb = plan === 'halb';
    szene.add.image(0, 0, `saustall-zimmer-${plan}${welt.level.nacht ? '-nacht' : ''}`).setOrigin(0).setDepth(EBENE.kulisse);
    this.pfeile = szene.add.graphics().setDepth(EBENE.effekte);
    const bilder = welt.level.zwei ? ['saustall-werfer', 'saustall-werfer2'] : ['saustall-werfer'];
    this.kinder = bilder.map((name) => ({ bild: szene.add.sprite(160, ANSICHT.bettKante, name, 0).setOrigin(0.5, 1).setDepth(EBENE.werfer), wirft: 0, bleibt: 0 }));
    for (const seite of welt.seiten) for (const moebel of seite.moebel) this.stelle(seite, moebel, plan);
  }

  /** Oben schaut jemand über den Rand. Zu zweit werfen sie nicht übereinander. */
  wirf(x: number): void {
    const { abstand, bleibt, platz } = ANSICHT.werfer;
    // Es wirft, wer am längsten nicht dran war. Gegeneinander bleibt jedes Kind auf seiner Seite.
    const frei = [...this.kinder].sort((a, b) => a.bleibt - b.bleibt)[0];
    const kind = this.halb && this.kinder.length > 1 ? this.kinder[x < 160 ? 0 : 1] : this.telefoniert && frei === this.kinder[0] ? this.kinder[1] : frei;
    if (!kind || (this.telefoniert && kind === this.kinder[0])) return;
    const andere = this.kinder.find((k) => k !== kind && k.bleibt > 0);
    const innen = x < 160 ? 1 : -1;
    const orte = [innen, -innen].map((seite) => Math.max(16, Math.min(304, Math.round(x) + seite * abstand)));
    kind.bild.setX(orte.find((o) => !andere || Math.abs(o - andere.bild.x) >= platz) ?? orte[0]);
    kind.wirft = WERTE.fall.wackelt;
    kind.bleibt = kind.wirft + bleibt;
  }

  klappere(x: number): void {
    const s = this.stuecke.find((k) => k.moebel.x + k.moebel.b / 2 === x);
    if (s) s.klappert = 16;
  }

  zeichne(zeit: number): void {
    this.pfeile.clear();
    this.telefoniert = this.stuecke.some((s) => sperre(s));
    for (const k of this.kinder) {
      if (k.bleibt > 0) k.bleibt--;
      if (k.wirft > 0) k.wirft--;
      const weg = !k.bleibt || (this.telefoniert && k === this.kinder[0]);
      k.bild.setFrame(werferbild(weg ? 'weg' : k.wirft > 0 && k.wirft < ANSICHT.werfer.wirftAb ? 'wirft' : 'schaut'));
    }
    for (const s of this.stuecke) {
      const passen = s.seite.figuren.filter((f) => {
        const oben = f.korb.at(-1);
        return !!oben && s.moebel.nimmt === sorteVon(oben.was);
      });
      const zu = sperre(s);
      const passt = passen.length > 0 && !zu?.unterwegs;
      if (s.klappert > 0) s.klappert--;
      s.bild?.setFrame(passt ? 1 : 0).setX(s.moebel.x + (s.klappert ? (s.klappert % 4 < 2 ? 1 : -1) : 0));
      this.setzeKind(s, !!zu?.unterwegs, zeit);
      // Klingelt es für dieses Möbel, steht dort die Warnung statt des Pfeils.
      const pfeil = passt && !zu;
      s.fuer?.setVisible(pfeil);
      if (!pfeil) continue;
      const [mitte, unten] = [s.moebel.x + s.moebel.b / 2, s.oben - 2 - Math.round(Math.abs(Math.sin(zeit * 0.1)) * 3)];
      this.pfeil(mitte, unten);
      if (s.fuer) this.anfangsbuchstaben(s.fuer, passen.map((f) => texte.figuren[f.wer][0]).join(' '), mitte, unten - 22);
    }
  }

  private stelle(seite: Seite, moebel: Moebel, plan: Plan): void {
    const { art, x, b } = moebel;
    const boden = ANSICHT.moebelBoden;
    let oben = boden - moebelhoch(art);
    // Das Bett gehört zur Kulisse.
    const bild = art === 'bett' ? undefined : this.szene.add.sprite(x, boden, `saustall-${art}-${plan}`, 0).setOrigin(0, 1).setDepth(EBENE.moebel);
    let schild: Stueck['schild'] = [];
    if (bild) {
      schild = this.schild(x + b / 2, oben - 2, ANSICHT.schilder[art as keyof typeof ANSICHT.schilder]);
      oben -= 19;
    }
    const fuer = seite.figuren.length > 1 ? new Pixeltext(this.szene, 0, 0, ' ', FARBE.hell).setDepth(EBENE.effekte + 0.1).setVisible(false) : undefined;
    this.stuecke.push({ seite, moebel, bild, schild, oben, klappert: 0, fuer });
  }

  /** Die Oma ist dran: Das Kind sitzt auf dem Möbel, die Beine vorne herunter, der Zettel darüber bleibt lesbar. */
  private setzeKind(s: Stueck, da: boolean, zeit: number): void {
    const { art, x, b } = s.moebel;
    if (art === 'bett') return;
    const S = ANSICHT.sitz;
    for (const teil of s.schild) teil.y = (teil.getData('unten') as number) - (da ? S.schildHoch - S[art] : 0);
    if (!da && !s.sitzt) return;
    s.sitzt ??= this.szene.add.sprite(0, 0, 'saustall-sitzt', 0).setOrigin(0.5, 1).setDepth(EBENE.moebel + 0.5);
    s.sitzt
      .setVisible(da)
      .setFrame(Math.floor(zeit / S.redet) % 2)
      .setFlipX(s.seite.rechts)
      .setPosition(Math.round(x + b / 2), ANSICHT.moebelBoden - moebelhoch(art) + S[art] + S.beine);
  }

  /** Ein Zettel über dem Möbel: Das kommt hier hinein. */
  private schild(x: number, unten: number, was: string): Stueck['schild'] {
    const g = this.szene.add.graphics().setDepth(EBENE.zeichen);
    const links = Math.round(x) - 9;
    g.fillStyle(0xb09c80).fillRect(links, unten - 16, 19, 17);
    g.fillStyle(0xfffaec).fillRect(links + 1, unten - 15, 17, 15);
    g.fillStyle(0xc8503c).fillRect(links + 8, unten - 17, 3, 2);
    const ding = this.szene.add.image(Math.round(x), unten - 1, 'saustall-dinge', dingbild(was)).setOrigin(0.5, 1).setDepth(EBENE.zeichen);
    g.setData('unten', 0);
    ding.setData('unten', ding.y);
    return [g, ding];
  }

  /** Wer zwei Körbe hat, muss wissen, wessen Pfeil es ist. */
  private anfangsbuchstaben(wort: Pixeltext, text: string, mitte: number, y: number): void {
    wort.setze(text).zentriere(mitte).setY(y);
    this.pfeile.fillStyle(PFEILRAND).fillRect(wort.x - 2, y - 1, wort.breite + 4, 9);
  }

  private pfeil(x: number, unten: number): void {
    const mitte = Math.round(x);
    const reihe = (y: number, halb: number, farbe: number): void => void this.pfeile.fillStyle(farbe).fillRect(mitte - halb, y, halb * 2 + 1, 1);
    for (let i = 0; i < 7; i++) reihe(unten - i, i + 1, PFEILRAND);
    this.pfeile.fillStyle(PFEILRAND).fillRect(mitte - 3, unten - 12, 7, 6);
    for (let i = 1; i < 6; i++) reihe(unten - i, i - 1, PFEIL);
    this.pfeile.fillStyle(PFEIL).fillRect(mitte - 2, unten - 11, 5, 6);
  }
}
