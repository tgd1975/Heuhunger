import * as Phaser from 'phaser';
import zeichen from '../../daten/zeichen.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { muster, SCHRIFTHOEHE } from '../../../gemeinsam/schrift/schrift';
import { LEERTASTE } from '../regeln/Satz';
import type { Taste } from '../regeln/typen';
import { texte } from '../texte';

const EIGENE = zeichen as Record<Taste, { gross: string[]; klein: string[] }>;

/** Setzt Buchstaben nebeneinander zu einem Muster zusammen, ohne die leeren Zeilen über den Großbuchstaben. */
function setzeWort(wort: string): string[] {
  const reihen = Array.from({ length: SCHRIFTHOEHE }, (_, y) => [...wort].map((z) => muster(z)[y]).join('.'));
  return reihen.slice(reihen.findIndex((r) => r.includes('#')));
}

function verdopple(bild: string[]): string[] {
  return bild.flatMap((r) => Array<string>(2).fill([...r].map((p) => p + p).join('')));
}

/** Was auf einer Taste steht, als Punktmuster: Pfeile und Umschaltzeichen sind eigene Bilder, der Rest ist Schrift. */
function bildZu(t: Taste, gross: boolean): string[] {
  if (t in EIGENE) return EIGENE[t][gross ? 'gross' : 'klein'];
  if (t === LEERTASTE) return setzeWort(texte.leertaste);
  return gross ? verdopple(setzeWort(t)) : setzeWort(t);
}

/** Beschriftung einer Taste, mittig um ihren Ort. */
export class Tastenzeichen extends Phaser.GameObjects.Graphics {
  constructor(szene: Phaser.Scene, x: number, y: number, t: Taste, gross: boolean) {
    super(szene);
    const bild = bildZu(t, gross);
    this.setPosition(Math.round(x - bild[0].length / 2), Math.round(y - bild.length / 2));
    this.fillStyle(FARBE.schrift);
    bild.forEach((reihe, dy) => {
      for (const lauf of reihe.matchAll(/#+/g)) this.fillRect(lauf.index, dy, lauf[0].length, 1);
    });
    szene.add.existing(this);
  }
}
