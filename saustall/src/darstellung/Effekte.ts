import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { schreibeGross } from '../../../gemeinsam/oberflaeche/grossschrift';
import { ANSICHT, EBENE } from '../ansicht';

const { teilchen: T } = ANSICHT;

interface Teilchen {
  x: number;
  y: number;
  vx: number;
  vy: number;
  leben: number;
  farbe: number;
}

interface Zahl {
  bild: Phaser.GameObjects.Container;
  y: number;
  alter: number;
  dauer: number;
  /** Große Schrift steigt nicht, und die neue ersetzt die alte. */
  banner: boolean;
}

const zwischen = ([von, bis]: number[]): number => von + Math.random() * (bis - von);

/** Staub, Funken, aufsteigende Zahlen. Zufall ist hier erlaubt, es ist nur fürs Auge. */
export class Effekte {
  private readonly stift: Phaser.GameObjects.Graphics;
  private teilchen: Teilchen[] = [];
  private zahlen: Zahl[] = [];
  private wolken: { bild: Phaser.GameObjects.Sprite; alter: number }[] = [];

  constructor(private readonly szene: Phaser.Scene) {
    this.stift = szene.add.graphics().setDepth(EBENE.effekte);
  }

  staub(x: number, y: number): void {
    this.wolken.push({ bild: this.szene.add.sprite(Math.round(x), y + 1, 'saustall-staub', 0).setOrigin(0.5, 1).setDepth(EBENE.effekte), alter: 0 });
  }

  spritze(x: number, y: number, anzahl: number, farben: number[]): void {
    for (let i = 0; i < anzahl; i++) {
      const w = (i / anzahl) * Math.PI * 2 + Math.random() * 0.5;
      const tempo = zwischen(T.tempo);
      this.teilchen.push({ x, y, vx: Math.cos(w) * tempo, vy: Math.sin(w) * tempo - 0.6, leben: zwischen(T.leben), farbe: farben[i % farben.length] });
    }
  }

  schreibe(x: number, y: number, text: string, farbe: number = FARBE.hell, dauer: number = ANSICHT.zahlDauer): void {
    const bild = schreibeGross(this.szene, x, 0, text, 1, farbe).setDepth(EBENE.zahlen);
    bild.x = Math.max(4, Math.min(316 - bild.getData('breite'), bild.x));
    let hier = Math.max(ANSICHT.kopfHoehe + 4, y);
    while (this.zahlen.some((z) => !z.banner && Math.abs(z.y - hier) < 8 && Math.abs(z.bild.x - bild.x) < 40)) hier += 9;
    this.zahlen.push({ bild, y: hier, alter: 0, dauer, banner: false });
  }

  /** Große Schrift, die stehen bleibt. Die zweite Zeile ist kleiner. */
  verkuende(zeilen: string[], farbe: number = FARBE.hell, dauer: number = ANSICHT.banner, groesse = 2): void {
    this.zahlen = this.zahlen.filter((z) => !z.banner || void z.bild.destroy());
    zeilen.forEach((zeile, i) => {
      const y = ANSICHT.bannerHoehe + i * 22;
      const bild = schreibeGross(this.szene, 160, y, zeile, i ? 1 : groesse, i ? FARBE.auswahl : farbe).setDepth(EBENE.zahlen);
      this.zahlen.push({ bild, y, alter: 0, dauer, banner: true });
    });
  }

  zeichne(): void {
    this.stift.clear();
    for (const t of this.teilchen) {
      t.vy += T.schwerkraft;
      t.x += t.vx;
      t.y += t.vy;
      const g = --t.leben < 8 ? 1 : 2;
      this.stift.fillStyle(t.farbe).fillRect(Math.round(t.x), Math.round(t.y), g, g);
    }
    this.teilchen = this.teilchen.filter((t) => t.leben > 0);
    this.wolken = this.wolken.filter((w) => {
      const nr = Math.floor(++w.alter / 5);
      if (nr > 2) w.bild.destroy();
      else w.bild.setFrame(nr);
      return nr <= 2;
    });
    this.zahlen = this.zahlen.filter((z) => {
      if (!z.banner) z.y = Math.max(ANSICHT.kopfHoehe + 2, z.y - ANSICHT.zahlSteigt);
      z.bild.setY(Math.round(z.y)).setVisible(z.alter < z.dauer - 12 || z.alter % 4 < 2);
      if (++z.alter < z.dauer) return true;
      z.bild.destroy();
      return false;
    });
  }
}
