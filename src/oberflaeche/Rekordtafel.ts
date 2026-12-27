import * as Phaser from 'phaser';
import garten from '../../daten/garten.json';
import texte from '../../daten/texte/de.json';
import { BREITE } from '../anzeige';
import { rekorde } from '../spielstand';
import { FARBE } from './farben';
import { Pixeltext } from './Pixeltext';

const t = texte as Record<string, string>;
const B = 288;
const H = 92;
const SPALTE = B / garten.level.length;

/** Bestenliste der Gartenlevel, eine Spalte pro Level. */
export class Rekordtafel extends Phaser.GameObjects.Container {
  constructor(szene: Phaser.Scene, beiSchliessen: () => void) {
    super(szene, (BREITE - B) / 2, 58);
    const g = szene.add.graphics();
    g.fillStyle(FARBE.holzDunkel).fillRect(0, 0, B, H);
    g.fillStyle(FARBE.holz).fillRect(1, 1, B - 2, H - 3);
    g.fillStyle(FARBE.holzHell).fillRect(1, 1, B - 2, 1);
    this.add(g);
    this.add(new Pixeltext(szene, 0, 4, t.rekorde_titel, FARBE.schrift).zentriere(B / 2));
    garten.level.forEach((level, i) => this.spalte(szene, g, level.id, i));
    this.add(new Pixeltext(szene, 0, H - 12, t.zurueck, FARBE.schrift).zentriere(B / 2));
    g.setInteractive(new Phaser.Geom.Rectangle(0, 0, B, H), Phaser.Geom.Rectangle.Contains);
    g.on('pointerdown', beiSchliessen);
    this.setDepth(40);
    szene.add.existing(this);
  }

  private spalte(szene: Phaser.Scene, g: Phaser.GameObjects.Graphics, id: string, i: number): void {
    const mitte = SPALTE * (i + 0.5);
    const liste = rekorde(id);
    this.add(new Pixeltext(szene, 0, 18, t[id], FARBE.schrift).zentriere(mitte));
    g.fillStyle(FARBE.holzDunkel).fillRect(mitte - 40, 28, 80, 1);
    if (liste.length === 0) {
      this.add(new Pixeltext(szene, 0, 42, t.rekorde_leer, FARBE.gesperrt).zentriere(mitte));
    }
    liste.forEach((e, platz) => {
      const y = 31 + platz * 9;
      this.add(new Pixeltext(szene, Math.round(mitte - 38), y, `${platz + 1}. ${e.name}`, FARBE.schrift));
      const punkte = new Pixeltext(szene, 0, y, String(e.punkte), FARBE.schrift);
      this.add(punkte.setX(Math.round(mitte + 38 - punkte.breite)));
    });
  }
}
