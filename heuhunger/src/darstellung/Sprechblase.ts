import type * as Phaser from 'phaser';
import daten from '../../daten/gespraech.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { lesezeitMs } from '../../../gemeinsam/schrift/lesezeit';
import { Pixeltext, ZEILENHOEHE } from '../../../gemeinsam/schrift/Pixeltext';
import { umbrich } from '../../../gemeinsam/schrift/schrift';
import type { Figurkoerper } from '../welt/Figurkoerper';
import { mitteX, unten } from '../welt/geometrie';
import type { Haltung } from '../welt/typen';
import type { Welt } from '../welt/Welt';
import type { Blickfeld } from './Blickfeld';
import { EBENE } from './ebenen';

const RAND = 4;
const SPITZE = 5;
/** So hoch ragt das Bild der Figur über ihre Füße. */
const KOPFHOEHE: Record<Haltung, number> = { normal: 24, kriechen: 15, maennchen: 35 };
/** Oben bleibt die Anzeige frei. */
const OBEN = 21;

/** Eine Blase, die an einer Figur hängt und immer ganz im Bild bleibt. */
export class Sprechblase {
  private readonly blase: Phaser.GameObjects.Graphics;
  private readonly text: Pixeltext;
  private rest = 0;
  private figur?: Figurkoerper;
  private b = 0;
  private h = 0;

  constructor(
    szene: Phaser.Scene,
    private readonly welt: Welt,
    private readonly blick: () => Blickfeld,
  ) {
    this.blase = szene.add.graphics().setScrollFactor(0).setDepth(EBENE.blasen).setVisible(false);
    this.text = new Pixeltext(szene, 0, 0, ' ', FARBE.schrift).fest().setDepth(EBENE.blasen + 1).setVisible(false);
  }

  get frei(): boolean {
    return this.rest <= 0;
  }

  sage(figur: Figurkoerper, text: string): void {
    const zeilen = umbrich(text, daten.blase.breite);
    this.figur = figur;
    this.text.setze(zeilen, FARBE.schrift, true);
    this.b = this.text.breite + RAND * 2 + 2;
    this.h = zeilen.length * ZEILENHOEHE + RAND * 2 - 3;
    this.rest = lesezeitMs(text) / 1000;
  }

  /** Hinter einer Tafel stört die Blase nur. */
  verstecke(): void {
    this.blase.setVisible(false);
    this.text.setVisible(false);
  }

  schweige(): void {
    this.rest = 0;
    this.zeichne(0);
  }

  zeichne(dt: number): void {
    this.rest -= dt;
    const sichtbar = this.rest > 0 && this.figur !== undefined;
    this.blase.setVisible(sichtbar);
    this.text.setVisible(sichtbar);
    if (!sichtbar || !this.figur) return;

    const f = this.figur;
    const a = this.blick().fuer(f);
    const maulX = Math.round(mitteX(f) + f.blick * 8 - a.x) + a.bildX;
    const kopfY = Math.round(this.scheitel(f) - a.y) - 2;
    const drunter = kopfY - SPITZE - this.h < OBEN;
    const y = drunter ? Math.max(OBEN, Math.round(unten(f) - a.y) + SPITZE + 3) : kopfY - SPITZE - this.h;
    const x = Math.max(a.bildX + 3, Math.min(a.bildX + a.breite - this.b - 3, maulX - Math.round(this.b / 2)));
    const spitzeX = Math.max(x + 6, Math.min(x + this.b - 7, maulX));

    this.blase.clear().fillStyle(FARBE.blaseRand);
    this.blase.fillRect(x + 1, y, this.b - 2, this.h).fillRect(x, y + 1, this.b, this.h - 2);
    for (let i = 0; i <= SPITZE; i++) {
      const w = Math.max(1, SPITZE - i);
      this.blase.fillRect(spitzeX - w, drunter ? y - i : y + this.h - 1 + i, w * 2, 1);
    }
    this.blase.fillStyle(FARBE.blase).fillRect(x + 1, y + 1, this.b - 2, this.h - 2);
    for (let i = 0; i < SPITZE - 1; i++) {
      const w = SPITZE - 1 - i;
      this.blase.fillRect(spitzeX - w, drunter ? y - i : y + this.h - 1 + i, w * 2, 1);
    }
    this.text.setPosition(x + RAND + 1, y + RAND - 2);
  }

  /** Oberkante der Figur, oder dessen, der gerade auf ihr sitzt. */
  private scheitel(f: Figurkoerper): number {
    const oben = this.welt.figuren.find((g) => g.traeger === f);
    return oben ? unten(oben) - KOPFHOEHE[oben.haltung] : unten(f) - KOPFHOEHE[f.haltung];
  }
}
