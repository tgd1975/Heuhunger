import * as Phaser from 'phaser';
import schrift from '../../daten/schrift.json';

const zeichen = schrift.zeichen as Record<string, string[]>;

function textbreite(text: string): number {
  return Math.max(1, [...text].reduce((b, z) => b + (zeichen[z]?.[0].length ?? 2) + 1, -1));
}

/** Text in der eigenen Pixelschrift. Ursprung ist oben links. */
export class Pixeltext extends Phaser.GameObjects.Graphics {
  private farbe: number;
  private inhalt = '';

  constructor(szene: Phaser.Scene, x: number, y: number, text: string, farbe: number) {
    super(szene, { x, y });
    this.farbe = farbe;
    szene.add.existing(this);
    this.setze(text);
  }

  get breite(): number {
    return textbreite(this.inhalt);
  }

  setze(text: string, farbe = this.farbe): this {
    this.inhalt = text;
    this.farbe = farbe;
    this.clear().fillStyle(farbe);
    let x = 0;
    for (const z of text) {
      const muster = zeichen[z] ?? zeichen[' '];
      muster.forEach((zeile, y) => {
        for (let i = 0; i < zeile.length; i++) if (zeile[i] === '#') this.fillRect(x + i, y, 1, 1);
      });
      x += muster[0].length + 1;
    }
    return this;
  }

  zentriere(mitteX: number): this {
    return this.setX(Math.round(mitteX - this.breite / 2));
  }
}
