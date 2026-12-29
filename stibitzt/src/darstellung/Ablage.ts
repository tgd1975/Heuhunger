import type * as Phaser from 'phaser';

/** Merkt sich, was ein Bild auf den Tisch legt, damit beim Wechsel alles samt Bewegung wieder weggeht. */
export class Ablage {
  private readonly dinge = new Set<Phaser.GameObjects.GameObject>();

  constructor(private readonly szene: Phaser.Scene) {}

  lege<T extends Phaser.GameObjects.GameObject>(ding: T): T {
    this.dinge.add(ding);
    ding.once('destroy', () => this.dinge.delete(ding));
    return ding;
  }

  raeume(): void {
    for (const ding of this.dinge) {
      this.szene.tweens.killTweensOf(ding);
      ding.destroy();
    }
  }
}
