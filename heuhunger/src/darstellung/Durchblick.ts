import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { KACHEL, mitteX } from '../welt/geometrie';
import type { Welt } from '../welt/Welt';
import { EBENE, NAME } from './ebenen';

/** So lange ist das Bild nach dem Schauen deutlich abgedunkelt, danach nur noch ein wenig. */
const DUNKEL_S = 2.6;
const WELLE_S = 0.9;
const WELLE_TEMPO = 330;
/** So weit neben einem hohlen Boden wird fester Boden als sicher markiert. */
const NACHBARN = 4;

type Feld = { x: number; y: number };

/** Was Muffin beim Schauen durchschaut: Das Bild wird dunkel, hohler Boden, sicherer Boden und Leckerli leuchten. */
export class Durchblick {
  private uhr = 0;
  private readonly decke: Phaser.GameObjects.Rectangle;
  private readonly stift: Phaser.GameObjects.Graphics;
  private readonly hohl: Feld[] = [];
  private readonly sicher: Feld[] = [];

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly welt: Welt,
  ) {
    this.decke = szene.add.rectangle(0, 0, 10, 10, FARBE.dunkel).setOrigin(0).setScrollFactor(0).setDepth(EBENE.sicht - 2).setName(NAME.jeHaelfte);
    this.stift = szene.add.graphics().setDepth(EBENE.sicht - 1);
    const { karte } = welt;
    for (let y = 0; y < karte.hoehe; y++) {
      for (let x = 0; x < karte.breite; x++) {
        if (karte.feld(x, y) === 'f') this.hohl.push({ x, y });
        else if (karte.feld(x, y) === '#' && karte.feld(x, y - 1) !== '#' && this.nebenHohlem(x, y)) this.sicher.push({ x, y });
      }
    }
  }

  zeichne(dt: number): void {
    this.uhr += dt;
    this.stift.clear();
    const rest = this.welt.sondiert;
    this.decke.setVisible(rest > 0);
    if (rest <= 0) return;
    const seit = this.welt.daten.bewegung.sichtSekunden - rest;
    const { width, height } = this.szene.scale;
    const dunkel = seit < DUNKEL_S ? 0.62 : 0.62 - Math.min(0.42, (seit - DUNKEL_S) * 0.4);
    this.decke.setSize(width, height).setAlpha(dunkel * Math.min(1, seit * 6, rest * 2));
    this.stift.setAlpha(rest > 2 || Math.floor(this.uhr * 6) % 2 ? 1 : 0.45);
    this.boden();
    this.leckerli();
    if (seit < WELLE_S) this.welle(seit);
  }

  private boden(): void {
    const g = this.stift;
    const puls = Math.floor(this.uhr * 3) % 2;
    for (const f of this.sicher) {
      g.fillStyle(FARBE.salatHell).fillRect(f.x * KACHEL, f.y * KACHEL - 1, KACHEL, 3);
    }
    for (const f of this.hohl) {
      if (this.welt.karte.eingebrochen.has(`${f.x},${f.y}`)) continue;
      const [x, y] = [f.x * KACHEL, f.y * KACHEL];
      g.fillStyle(FARBE.warnung, 0.55).fillRect(x, y, KACHEL, KACHEL);
      g.fillStyle(puls ? FARBE.hell : FARBE.gold);
      for (let i = 0; i < 7; i++) g.fillRect(x + 4 + i, y + 4 + i, 2, 1).fillRect(x + 10 - i, y + 4 + i, 2, 1);
    }
  }

  /** Vier kurze Strahlen um jedes Leckerli, das noch da ist. */
  private leckerli(): void {
    const weit = 8 + (Math.floor(this.uhr * 4) % 3);
    this.stift.fillStyle(FARBE.gold);
    for (const d of this.welt.funde) {
      if (d.weg || d.art !== 'leckerli') continue;
      const [x, y] = [Math.round(mitteX(d)), Math.round(d.y + d.h / 2)];
      this.stift.fillRect(x, y - weit - 3, 1, 4).fillRect(x, y + weit, 1, 4).fillRect(x - weit - 3, y, 4, 1).fillRect(x + weit, y, 4, 1);
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this.stift.fillRect(x + a * (weit - 2), y + b * (weit - 2), 2, 2);
    }
  }

  private welle(seit: number): void {
    const muffin = this.welt.hole('muffin');
    if (!muffin) return;
    this.stift.lineStyle(2, FARBE.hell, 1 - seit / WELLE_S).strokeCircle(mitteX(muffin), muffin.y + 6, 10 + seit * WELLE_TEMPO);
  }

  private nebenHohlem(x: number, y: number): boolean {
    const { karte } = this.welt;
    for (const richtung of [-1, 1]) {
      for (let i = 1; i <= NACHBARN; i++) {
        const c = karte.feld(x + richtung * i, y);
        if (c === 'f') return true;
        if (c !== '#') break;
      }
    }
    return false;
  }
}
