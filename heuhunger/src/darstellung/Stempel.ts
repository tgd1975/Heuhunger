import * as Phaser from 'phaser';
import { bild } from '../../../gemeinsam/grafik/bilder';
import { sichtbar, type Blickfeld } from './Blickfeld';

/** So weit neben dem Bild wird noch gezeichnet. */
const RAND = 70;

export interface Stempelart {
  ebene: number;
  spiegeln?: boolean;
  alpha?: number;
  winkel?: number;
  /** Nur ab dieser Bildzeile zeichnen (oben abgeschnitten). */
  abOben?: number;
  /** Nur so viele Bildzeilen von oben zeichnen. */
  nurOben?: number;
}

/**
 * Bilder im Zurufstil: Jede Ansicht sagt in jedem Bild, was wo steht. Was nicht mehr
 * genannt wird, verschwindet. Positionen meinen immer die Mitte der Unterkante.
 */
export class Stempel {
  private readonly bilder = new Map<string, { bild: Phaser.GameObjects.Image; name: string; runde: number }>();
  private runde = 0;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly blick: () => Blickfeld,
  ) {}

  beginne(): void {
    this.runde++;
  }

  setze(schluessel: string, name: string, x: number, y: number, art: Stempelart): void {
    if (!sichtbar(this.blick().ausschnitte, x, RAND)) return;
    let eintrag = this.bilder.get(schluessel);
    if (!eintrag) {
      eintrag = { bild: this.szene.add.image(0, 0, '__DEFAULT').setOrigin(0.5, 1), name: '', runde: 0 };
      this.bilder.set(schluessel, eintrag);
    }
    const b = eintrag.bild;
    if (eintrag.name !== name) {
      const { textur, teil } = bild(this.szene, name);
      b.setTexture(textur, teil).setOrigin(0.5, 1);
      eintrag.name = name;
    }
    eintrag.runde = this.runde;
    // Ungerade Breiten sauber aufs Pixelraster legen; gedreht wird um die Mitte.
    const mitteX = Math.round(x - b.width / 2) + b.width / 2;
    if (art.winkel === undefined) b.setOrigin(0.5, 1).setPosition(mitteX, Math.round(y));
    else b.setOrigin(0.5).setPosition(mitteX, Math.round(y - b.height / 2));
    b.setVisible(true).setDepth(art.ebene);
    b.setFlipX(art.spiegeln ?? false).setAlpha(art.alpha ?? 1).setAngle(art.winkel ?? 0);
    if (art.abOben || art.nurOben) b.setCrop(0, art.abOben ?? 0, b.width, (art.nurOben ?? b.height) - (art.abOben ?? 0));
    else if (b.isCropped) b.setCrop();
  }

  raeumeAuf(): void {
    for (const e of this.bilder.values()) if (e.runde !== this.runde) e.bild.setVisible(false);
  }
}
