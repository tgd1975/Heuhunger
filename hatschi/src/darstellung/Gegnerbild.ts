import type * as Phaser from 'phaser';
import { ANSICHT, EBENE, OBEN } from '../ansicht';
import { gegnerbild } from '../grafik';
import type { Blase } from '../welt/Blase';
import type { Fliegender } from '../welt/Futter';
import type { Lurch } from '../welt/Lurch';
import type { Gegnerart } from '../welt/typen';

export function neuerGegner(szene: Phaser.Scene, art: Gegnerart): Phaser.GameObjects.Sprite {
  return szene.add.sprite(0, 0, `hatschi-${art}`).setOrigin(0.5, 1);
}

/** Läuft frei herum. */
export function zeichneFreien(bild: Phaser.GameObjects.Sprite, g: Lurch, zeit: number): void {
  const zwei = Math.floor((zeit + g.nr * 5) / (g.gereizt ? 4 : 8)) % 2 === 1;
  bild.setFrame(gegnerbild(g.gereizt ? (zwei ? 'gereizt2' : 'gereizt') : !g.amBoden ? 'sprung' : zwei ? 'laufen2' : 'laufen'));
  bild.setFlipX(g.richtung < 0).setAngle(0).setOrigin(0.5, 1).setDepth(EBENE.gegner);
  bild.setPosition(Math.round(g.x), Math.round(g.y) + OBEN);
}

/** Zappelt in der Blase, gegen Ende immer wilder. */
export function zeichneGefangenen(bild: Phaser.GameObjects.Sprite, b: Blase, platz: number, zeit: number): void {
  const wild = 1 + b.unruhe * 2;
  bild.setFrame(gegnerbild(Math.floor((zeit * wild) / 10) % 2 ? 'gefangen2' : 'gefangen'));
  const dreh = Math.round(Math.sin(zeit * ANSICHT.blase.zappeln * wild + platz * 2) * 1.6) * 9;
  const seite = b.inhalt.length > 1 ? (platz ? 4 : -4) : 0;
  bild.setOrigin(0.5, 0.64).setAngle(dreh).setDepth(EBENE.blasen - 1);
  bild.setPosition(Math.round(b.x) + seite, Math.round(b.y) + OBEN + (platz ? 1 : 0));
}

/** Sauber und im hohen Bogen, dreht sich in Vierteln, damit die Pixel scharf bleiben. */
export function zeichneFliegenden(bild: Phaser.GameObjects.Sprite, f: Fliegender): void {
  bild.setFrame(gegnerbild('sauber')).setOrigin(0.5, 0.64).setDepth(EBENE.fliegende);
  bild.setAngle(Math.floor(f.alter / 5) * 90 * Math.sign(f.vx || 1));
  bild.setPosition(Math.round(f.x), Math.round(f.y) - 5 + OBEN);
}
