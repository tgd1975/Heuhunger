import * as Phaser from 'phaser';
import { muster, schriftform, textbreite } from './schrift';

export const ZEILENHOEHE = 9;

/** Text in der eigenen Pixelschrift, auch mehrzeilig. Ursprung ist oben links. */
export class Pixeltext extends Phaser.GameObjects.Graphics {
  private farbe: number;
  private zeilen: string[] = [];

  constructor(szene: Phaser.Scene, x: number, y: number, text: string | string[], farbe: number) {
    super(szene, { x, y });
    this.farbe = farbe;
    szene.add.existing(this);
    this.setze(text);
  }

  get breite(): number {
    return Math.max(1, ...this.zeilen.map(textbreite));
  }

  /** Mehrere Zeilen stehen untereinander, auf Wunsch mittig zueinander. */
  setze(text: string | string[], farbe = this.farbe, mittig = false): this {
    const neu = (Array.isArray(text) ? text : [text]).map(schriftform);
    if (farbe === this.farbe && neu.length === this.zeilen.length && neu.every((z, i) => z === this.zeilen[i])) return this;
    this.zeilen = neu;
    this.farbe = farbe;
    this.clear().fillStyle(farbe);
    const breite = this.breite;
    neu.forEach((zeile, i) => this.male(zeile, mittig ? Math.floor((breite - textbreite(zeile)) / 2) : 0, i * ZEILENHOEHE));
    return this;
  }

  zentriere(mitteX: number): this {
    return this.setX(Math.round(mitteX - this.breite / 2));
  }

  /** Bleibt am Bildschirm stehen, wenn die Kamera fährt. */
  fest(): this {
    return this.setScrollFactor(0);
  }

  private male(zeile: string, x: number, y: number): void {
    for (const z of zeile) {
      const bild = muster(z);
      bild.forEach((reihe, dy) => {
        for (const lauf of reihe.matchAll(/#+/g)) this.fillRect(x + lauf.index, y + dy, lauf[0].length, 1);
      });
      x += bild[0].length + 1;
    }
  }
}
