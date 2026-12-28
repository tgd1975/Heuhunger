import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { BREITE } from '../../../gemeinsam/rahmen/spiel';
import buehne from '../../daten/buehne.json';
import { Schriftbild } from '../darstellung/Schriftbild';
import { faerbe } from '../darstellung/tippfarben';
import { breite } from '../darstellung/tippschrift';
import type { Tippzeile } from '../uebung/Tippzeile';

const PLATZ = 130;
const MASS = 2;

/** Ein Zettel mit dem Wort, das gerade getippt wird. */
export class Wortschild {
  private readonly zettel: Phaser.GameObjects.Graphics;
  private readonly wort: Schriftbild;

  constructor(private readonly szene: Phaser.Scene, private readonly y: number = buehne.wort.y) {
    this.zettel = szene.add.graphics();
    this.wort = new Schriftbild(szene, 0, y + 6, PLATZ).setScale(MASS);
  }

  zeige(zeile: Tippzeile, folge?: string): void {
    const b = breite(zeile.anzeige) * MASS;
    const rand = Math.max(120, b + 28);
    const x = Math.round((BREITE - rand) / 2);
    const h = buehne.wort.hoehe;
    this.zettel.clear().fillStyle(FARBE.holzDunkel).fillRect(x, this.y, rand, h).fillStyle(FARBE.hell).fillRect(x + 1, this.y + 1, rand - 2, h - 3);
    this.wort.setX(Math.round((BREITE - b) / 2)).zeile(faerbe(zeile, folge));
  }

  /** Das fertige Wort steigt auf und verschwindet, getippt werden kann sofort weiter. */
  flieg(text: string): void {
    const fertig = new Schriftbild(this.szene, Math.round((BREITE - breite(text) * MASS) / 2), this.y - 2, PLATZ);
    fertig.setScale(MASS).einfarbig(text, buehne.farben.fertig);
    this.szene.tweens.add({ targets: fertig, y: this.y - 18, alpha: { from: 0.7, to: 0 }, duration: 320, onComplete: () => fertig.destroy() });
  }
}
