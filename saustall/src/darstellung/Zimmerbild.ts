import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { ANSICHT, EBENE } from '../ansicht';
import { dingbild, moebelhoch, werferbild, type Plan } from '../grafik';
import type { Moebel } from '../welt/Moebel';
import type { Seite } from '../welt/Seite';
import { texte } from '../texte';
import type { Welt } from '../welt/Welt';
import { sorteVon, WERTE } from '../welt/werte';

const PFEIL = 0xf0a83c;
const PFEILRAND = 0x4a2e1c;

interface Stueck {
  seite: Seite;
  moebel: Moebel;
  bild?: Phaser.GameObjects.Sprite;
  /** Unterkante des Pfeils */
  oben: number;
  klappert: number;
  /** Miteinander: über dem Pfeil, für wen er gilt */
  fuer?: Pixeltext;
}

/** Kulisse, Möbel mit Schildern, und oben das Kind, das alles herunterwirft. */
export class Zimmerbild {
  private readonly stuecke: Stueck[] = [];
  private readonly pfeile: Phaser.GameObjects.Graphics;
  private readonly werfer: Phaser.GameObjects.Sprite;
  private wirft = 0;
  private bleibt = 0;

  constructor(
    private readonly szene: Phaser.Scene,
    welt: Welt,
  ) {
    const plan: Plan = welt.art === 'gegeneinander' ? 'halb' : 'allein';
    szene.add.image(0, 0, `saustall-zimmer-${plan}`).setOrigin(0).setDepth(EBENE.kulisse);
    this.pfeile = szene.add.graphics().setDepth(EBENE.effekte);
    this.werfer = szene.add.sprite(160, ANSICHT.bettKante, 'saustall-werfer', 0).setOrigin(0.5, 1).setDepth(EBENE.werfer);
    for (const seite of welt.seiten) for (const moebel of seite.moebel) this.stelle(seite, moebel, plan);
  }

  /** Oben schaut jemand über den Rand. */
  wirf(x: number): void {
    this.werfer.setX(Math.max(16, Math.min(304, Math.round(x) + (x < 160 ? 1 : -1) * ANSICHT.werfer.abstand)));
    this.wirft = WERTE.fall.wackelt;
    this.bleibt = this.wirft + ANSICHT.werfer.bleibt;
  }

  klappere(x: number): void {
    const s = this.stuecke.find((k) => k.moebel.x + k.moebel.b / 2 === x);
    if (s) s.klappert = 16;
  }

  zeichne(zeit: number): void {
    this.pfeile.clear();
    if (this.bleibt > 0) this.bleibt--;
    if (this.wirft > 0) this.wirft--;
    this.werfer.setFrame(werferbild(!this.bleibt ? 'weg' : this.wirft > 0 && this.wirft < ANSICHT.werfer.wirftAb ? 'wirft' : 'schaut'));
    for (const s of this.stuecke) {
      const passen = s.seite.figuren.filter((f) => {
        const oben = f.korb.at(-1);
        return !!oben && s.moebel.nimmt === sorteVon(oben.was);
      });
      const passt = passen.length > 0;
      if (s.klappert > 0) s.klappert--;
      s.bild?.setFrame(passt ? 1 : 0).setX(s.moebel.x + (s.klappert ? (s.klappert % 4 < 2 ? 1 : -1) : 0));
      s.fuer?.setVisible(passt);
      if (!passt) continue;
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
    if (bild) {
      this.schild(x + b / 2, oben - 2, ANSICHT.schilder[art as keyof typeof ANSICHT.schilder]);
      oben -= 19;
    }
    const fuer = seite.figuren.length > 1 ? new Pixeltext(this.szene, 0, 0, ' ', FARBE.hell).setDepth(EBENE.effekte + 0.1).setVisible(false) : undefined;
    this.stuecke.push({ seite, moebel, bild, oben, klappert: 0, fuer });
  }

  /** Ein Zettel über dem Möbel: Das kommt hier hinein. */
  private schild(x: number, unten: number, was: string): void {
    const g = this.szene.add.graphics().setDepth(EBENE.zeichen);
    const links = Math.round(x) - 9;
    g.fillStyle(0xb09c80).fillRect(links, unten - 16, 19, 17);
    g.fillStyle(0xfffaec).fillRect(links + 1, unten - 15, 17, 15);
    g.fillStyle(0xc8503c).fillRect(links + 8, unten - 17, 3, 2);
    this.szene.add.image(Math.round(x), unten - 1, 'saustall-dinge', dingbild(was)).setOrigin(0.5, 1).setDepth(EBENE.zeichen);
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
