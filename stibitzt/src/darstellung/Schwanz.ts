import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import { schwanzansatz } from './Mauszeiger';

const S = ansicht.schwanz;
const RAND = 0x3c3846;
const KABEL = 0x8c8a9c;

/** Das Kabel der Maus. Es schleift hinter dem Zeiger her, Glied für Glied. */
export class Schwanz {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly glieder: { x: number; y: number }[] = [];

  constructor(private readonly szene: Phaser.Scene) {
    this.g = szene.add.graphics().setDepth(1000);
    for (let i = 0; i < S.glieder; i++) this.glieder.push({ x: 160 + i * S.lang, y: 99 + i * S.lang });
  }

  aktualisiere(): void {
    const { x, y } = this.szene.input.activePointer;
    const an = schwanzansatz(this.szene);
    this.glieder[0] = { x: x + an.x, y: y + an.y };
    for (let i = 1; i < this.glieder.length; i++) {
      const [vor, hier] = [this.glieder[i - 1], this.glieder[i]];
      const [dx, dy] = [hier.x - vor.x, hier.y - vor.y];
      const weit = Math.hypot(dx, dy) || 1;
      if (weit > S.lang) this.glieder[i] = { x: vor.x + (dx / weit) * S.lang, y: vor.y + (dy / weit) * S.lang };
    }
    this.g.clear();
    if (!this.szene.input.isOver) return;
    this.male(RAND, 1);
    this.male(KABEL, 0);
  }

  private male(farbe: number, rand: number): void {
    this.g.fillStyle(farbe);
    for (let i = 1; i < this.glieder.length; i++) {
      const [a, b] = [this.glieder[i - 1], this.glieder[i]];
      for (let t = 0; t < S.lang; t++) {
        const q = t / S.lang;
        this.g.fillRect(Math.round(a.x + (b.x - a.x) * q) - rand, Math.round(a.y + (b.y - a.y) * q) - rand, 1 + rand * 2, 1 + rand * 2);
      }
    }
  }
}
