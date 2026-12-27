import * as Phaser from 'phaser';
import { glyphe, HOEHE, maleZeichen } from './tippschrift';

let zaehler = 0;

export interface Farbzeichen {
  z: string;
  farbe: string;
  /** Farbe eines Strichs unter dem Zeichen. */
  strich?: string;
}

/** Text in der Tippschrift, jedes Zeichen in eigener Farbe. Liegt auf einer eigenen Textur, deshalb günstig zu verschieben. */
export class Schriftbild extends Phaser.GameObjects.Image {
  private readonly flaeche: Phaser.Textures.CanvasTexture;

  constructor(szene: Phaser.Scene, x: number, y: number, b: number, h = HOEHE + 2) {
    const name = `schriftbild-${(zaehler += 1)}`;
    const flaeche = szene.textures.createCanvas(name, Math.max(1, b), Math.max(1, h))!;
    super(szene, x, y, name);
    this.flaeche = flaeche;
    this.setOrigin(0);
    szene.add.existing(this);
    this.once('destroy', () => szene.textures.exists(name) && szene.textures.remove(name));
  }

  /** Löscht und malt neu, wohin und was entscheidet die Funktion. */
  male(malen: (stift: CanvasRenderingContext2D) => void): this {
    const stift = this.flaeche.context;
    stift.clearRect(0, 0, this.flaeche.width, this.flaeche.height);
    malen(stift);
    this.flaeche.refresh();
    return this;
  }

  /** Eine Zeile ab x = 0. */
  zeile(text: readonly Farbzeichen[]): this {
    return this.male((stift) => {
      let x = 0;
      for (const { z, farbe, strich } of text) {
        const b = glyphe(z)[0].length;
        maleZeichen(stift, z, x, 0, farbe);
        if (strich) {
          stift.fillStyle = strich;
          stift.fillRect(x - Math.max(0, 3 - b), HOEHE, Math.max(3, b), 1);
        }
        x += b + 1;
      }
    });
  }

  einfarbig(text: string, farbe: string): this {
    return this.zeile([...text].map((z) => ({ z, farbe })));
  }
}
