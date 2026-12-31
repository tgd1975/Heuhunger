import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext, ZEILENHOEHE } from '../../../gemeinsam/schrift/Pixeltext';
import WERTE from '../../daten/werte.json';
import { brich } from '../welt/zeilen';
import type { Wer } from '../welt/typen';
import type { Welt } from '../welt/Welt';
import { BILD } from './Raumbild';

const TIEFE = 700;

/** Die Sprechblase über dem, der gerade redet. Im Gespräch steht ▶ darin. */
export class Blase {
  private readonly grund: Phaser.GameObjects.Graphics;
  private readonly text: Pixeltext;
  private readonly weiter: Pixeltext;

  constructor(szene: Phaser.Scene) {
    this.grund = szene.add.graphics().setDepth(TIEFE).setScrollFactor(0);
    this.text = new Pixeltext(szene, 0, 0, ' ', FARBE.blaseRand).setDepth(TIEFE + 1).fest();
    this.weiter = new Pixeltext(szene, 0, 0, '▶', FARBE.gold).setDepth(TIEFE + 1).fest();
  }

  /** Wo der Kopf dessen ist, der spricht, in Bildkoordinaten */
  private kopf(w: Welt, wer: string, kamera: number): { x: number; y: number } {
    if (wer === 'muffin' || wer === 'brownie') {
      const f = w.figuren[wer as Wer];
      if (f.da) return { x: f.x - kamera, y: w.fuss(wer as Wer) - 30 };
    }
    const ort = w.raum.sprecher?.(w, wer);
    if (ort) return { x: ort.x - kamera, y: ort.y };
    const ding = w.ding(wer);
    if (ding) return { x: ding.x - kamera, y: ding.y - 24 };
    return { x: BILD.breite / 2, y: 46 };
  }

  zeichne(w: Welt, kamera: number): void {
    const blase = w.blase;
    this.grund.clear();
    this.text.setVisible(!!blase);
    this.weiter.setVisible(!!blase?.wartet && Math.floor(w.t / 24) % 3 !== 2);
    if (!blase) return;
    this.text.setze(brich(blase.text, WERTE.blase.zeichen), blase.klein ? FARBE.gesperrt : FARBE.blaseRand, true);
    const zeilen = brich(blase.text, WERTE.blase.zeichen).length;
    // Wer leise ist, bekommt eine knappe Blase.
    const rand = blase.klein ? 3 : 5;
    const b = this.text.breite + 2 * rand + (blase.wartet ? 8 : 0);
    const h = zeilen * ZEILENHOEHE + (blase.klein ? 3 : 6);
    const kopf = this.kopf(w, blase.wer, kamera);
    const x = Math.round(Math.max(2, Math.min(BILD.breite - b - 2, kopf.x - b / 2)));
    const y = Math.round(Math.max(2, Math.min(BILD.hoehe - h - 8, kopf.y - h - 5)));
    const spitze = Math.round(Math.max(x + 6, Math.min(x + b - 7, kopf.x)));
    this.grund.fillStyle(FARBE.blaseRand).fillRect(x, y - 1, b, h + 2).fillRect(x - 1, y, b + 2, h);
    this.grund.fillStyle(FARBE.blase).fillRect(x, y, b, h);
    this.grund.fillStyle(FARBE.blaseRand).fillTriangle(spitze - 4, y + h + 1, spitze + 4, y + h + 1, spitze, y + h + 6);
    this.grund.fillStyle(FARBE.blase).fillTriangle(spitze - 3, y + h, spitze + 3, y + h, spitze, y + h + 4);
    this.text.setPosition(x + rand, y + (blase.klein ? 2 : 3));
    this.weiter.setPosition(x + b - 8, y + h - 8);
  }
}
