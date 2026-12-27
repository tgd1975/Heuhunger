import type * as Phaser from 'phaser';
import { hintergrundtextur } from '../../../gemeinsam/grafik/bilder';
import { EBENE } from './ebenen';

const TEMPO = 0.35;

/** Fährt langsamer mit als das Level und wiederholt sich waagrecht. */
export class Hintergrund {
  private readonly bild: Phaser.GameObjects.TileSprite;

  constructor(private readonly szene: Phaser.Scene, welt: string) {
    const name = hintergrundtextur(szene, welt);
    const hoehe = szene.textures.get(name).getSourceImage().height;
    this.bild = szene.add.tileSprite(0, 0, szene.scale.width, hoehe, name).setOrigin(0).setScrollFactor(0).setDepth(EBENE.himmel);
  }

  /** `senkrecht`: 0 = Kamera ganz oben im Level, 1 = ganz unten. */
  zeichne(scrollX: number, senkrecht: number): void {
    const { width, height } = this.szene.scale;
    if (this.bild.width !== width) this.bild.setSize(width, this.bild.height);
    this.bild.setTilePosition(Math.round(scrollX * TEMPO), 0);
    this.bild.setY(-Math.round((this.bild.height - height) * senkrecht));
  }
}
