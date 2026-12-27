import * as Phaser from 'phaser';
import buehne from '../../daten/buehne.json';
import { absaetze, mitLuecken, neuDurch } from '../uebung/brief';
import { Schriftbild } from './Schriftbild';
import { breite, glyphe, maleZeichen, umbruch } from './tippschrift';

const P = buehne.papier;
const F = buehne.farben;
const B = 304;
const H = 146;

interface Platz {
  z: string;
  x: number;
  y: number;
}

/** Jedes Zeichen hat seinen festen Platz, damit nichts springt, wenn Lücken voll werden. */
const plaetze: readonly Platz[] = ((): Platz[] => {
  const alle: Platz[] = [];
  let y = 0;
  absaetze.forEach((absatz, nr) => {
    if (nr) y += 4;
    for (const { von, bis } of umbruch(absatz, B - 2 * P.rand)) {
      const zeile = absatz.slice(von, bis);
      [...zeile].forEach((z, i) => alle.push({ z, x: i ? breite(zeile.slice(0, i)) + 1 : 0, y }));
      y += P.zeile;
    }
  });
  return alle;
})();

/** Der Brief zum Anschauen: Bekanntes steht da, der Rest sind Lücken, frisch Gelerntes leuchtet. */
export class Briefpapier extends Phaser.GameObjects.Container {
  private readonly schrift: Schriftbild;
  private readonly glanz: Schriftbild;

  constructor(szene: Phaser.Scene, x = P.x, y = P.y) {
    super(szene, x, y);
    szene.add.existing(this);
    this.add(szene.add.image(0, 0, 'pfoten-papier').setOrigin(0));
    this.schrift = new Schriftbild(szene, P.rand, 8, B - P.rand, H - 8);
    this.glanz = new Schriftbild(szene, P.rand, 8, B - P.rand, H - 8);
    this.add([this.schrift, this.glanz]);
  }

  zeige(tasten: readonly string[], neue?: string): this {
    const zustand = mitLuecken(plaetze.map((p) => p.z).join(''), tasten);
    const male = (stift: CanvasRenderingContext2D, nurNeue: boolean): void => {
      plaetze.forEach(({ z, x, y }, i) => {
        const frisch = neue !== undefined && neuDurch(z, neue);
        if (nurNeue && !frisch) return;
        if (zustand[i].art === 'da') {
          // Kleine Buchstaben rücken an ihr Wort, der Platz ist für den großen gerechnet.
          const rechts = glyphe(z)[0].length - glyphe(zustand[i].z)[0].length;
          if (frisch) {
            stift.fillStyle = F.neu;
            stift.fillRect(x - 1, y, glyphe(z)[0].length + 2, 11);
          }
          maleZeichen(stift, zustand[i].z, x + rechts, y, F.tinte);
        }
        if (zustand[i].art === 'luecke') {
          stift.fillStyle = F.luecke;
          stift.fillRect(x, y + 8, glyphe(z)[0].length, 1);
        }
      });
    };
    this.schrift.male((s) => male(s, false));
    this.scene.tweens.killTweensOf(this.glanz);
    this.glanz.setAlpha(0);
    if (neue !== undefined) {
      this.glanz.male((s) => male(s, true)).setAlpha(1).setY(4);
      this.scene.tweens.add({ targets: this.glanz, y: 8, duration: 350, ease: 'Bounce.easeOut' });
    }
    return this;
  }
}
