import * as Phaser from 'phaser';
import { ladeBilder } from '../darstellung/laden';

export class Laden extends Phaser.Scene {
  constructor() {
    super('laden');
  }

  preload(): void {
    ladeBilder(this);
  }

  create(): void {
    const wunsch = this.registry.get('wunsch') as object | undefined;
    if (wunsch) this.scene.start('spiel', wunsch);
    else this.scene.start('titel');
  }
}
