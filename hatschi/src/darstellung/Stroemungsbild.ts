import type * as Phaser from 'phaser';
import { ANSICHT, EBENE, OBEN } from '../ansicht';
import type { Karte } from '../welt/Karte';
import { BREIT, FELD, HOCH, WERTE } from '../welt/werte';

const { anzahl, leben, farbe, tempo } = ANSICHT.stroemung;

interface Flocke {
  x: number;
  y: number;
  alter: number;
  ende: number;
}

/** Winzige Schaumflocken ziehen mit der Strömung, damit man sieht, wohin die Blasen treiben. */
export class Stroemungsbild {
  private readonly stift: Phaser.GameObjects.Graphics;
  private readonly flocken: Flocke[];

  constructor(
    szene: Phaser.Scene,
    private readonly karte: Karte,
  ) {
    this.stift = szene.add.graphics().setDepth(EBENE.schatten - 1);
    this.flocken = Array.from({ length: anzahl }, () => this.neu(Math.random()));
  }

  zeichne(): void {
    this.stift.clear();
    this.flocken.forEach((f, i) => {
      const s = this.karte.stroemung(f.x, f.y);
      const vx = s.x * WERTE.blase.seitTempo * tempo;
      const vy = s.y * WERTE.blase.steigTempo * tempo;
      f.x += vx;
      f.y += vy;
      if (++f.alter > f.ende || f.y < 2 * FELD || (!vx && !vy)) this.flocken[i] = this.neu();
      const blass = Math.min(1, f.alter / 20, (f.ende - f.alter) / 20);
      // Ein kurzer Strich in Richtung der Strömung
      this.stift.fillStyle(Number(farbe), 0.75 * Math.max(0, blass));
      for (let k = 0; k < 3; k++) this.stift.fillRect(Math.round(f.x - vx * k * 2.4), Math.round(f.y - vy * k * 2.4) + OBEN, 1, 1);
    });
  }

  private neu(anteil = 0): Flocke {
    return { x: FELD + Math.random() * (BREIT - 2 * FELD), y: 2 * FELD + Math.random() * (HOCH - 3 * FELD), alter: anteil * leben, ende: leben * (0.6 + Math.random() * 0.4) };
  }
}
