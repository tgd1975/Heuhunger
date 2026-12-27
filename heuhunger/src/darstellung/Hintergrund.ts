import type * as Phaser from 'phaser';
import { hintergrundtextur } from '../../../gemeinsam/grafik/bilder';
import type { Ausschnitt } from './Blickfeld';
import { EBENE, NAME } from './ebenen';

const TEMPO = 0.35;

/** Fährt langsamer mit als das Level und wiederholt sich waagrecht. Zu zweit hat jede Bildhälfte ihren eigenen. */
export class Hintergrund {
  private readonly bild: Phaser.GameObjects.TileSprite;

  constructor(private readonly szene: Phaser.Scene, welt: string, haelfte: 0 | 1 = 0) {
    const name = hintergrundtextur(szene, welt);
    const hoehe = szene.textures.get(name).getSourceImage().height;
    this.bild = szene.add.tileSprite(0, 0, szene.scale.width, hoehe, name).setOrigin(0).setScrollFactor(0).setDepth(EBENE.himmel);
    this.bild.setName(NAME.hintergrund[haelfte]);
  }

  zeichne(a: Ausschnitt | undefined): void {
    this.bild.setVisible(a !== undefined);
    if (!a) return;
    if (this.bild.width !== a.breite) this.bild.setSize(a.breite, this.bild.height);
    // Der zweite Teil gleicht aus, dass eine rechte Hälfte weiter rechts im Bild beginnt.
    this.bild.setTilePosition(Math.round(a.x * TEMPO + a.bildX * (1 - TEMPO)), 0);
    this.bild.setY(-Math.round((this.bild.height - this.szene.scale.height) * a.senkrecht));
  }

  loese(): void {
    this.bild.destroy();
  }
}
