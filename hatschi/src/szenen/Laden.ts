import * as Phaser from 'phaser';
import { richteBilderEin } from '../../../gemeinsam/grafik/bilder';
import { ladeBilder } from '../grafik';
import { vorspannGesehen } from '../spielstand';

/** Lädt alles einmal, danach geht es ohne Warten weiter. */
export class Laden extends Phaser.Scene {
  constructor() {
    super('laden');
  }

  preload(): void {
    ladeBilder(this);
  }

  create(): void {
    richteBilderEin(this);
    this.scene.launch('vorhang');
    // In der Entwicklung darf die Adresse eine Szene vorgeben.
    const wunsch = this.registry.get('wunsch') as { szene: string; daten: object } | undefined;
    if (wunsch) this.scene.start(wunsch.szene, wunsch.daten);
    else this.scene.start(vorspannGesehen() ? 'menue' : 'vorspann');
  }
}
