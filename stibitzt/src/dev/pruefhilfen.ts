import type * as Phaser from 'phaser';
import type { Runde } from '../regeln/Runde';
import type { Rundenszene } from '../szenen/Rundenszene';

/** Nur in der Entwicklung: window.stibitzt zeigt Prüfskripten, was gerade am Tisch liegt. */
export function richtePruefungEin(spiel: Phaser.Game): void {
  Object.defineProperty(window, 'stibitzt', {
    value: {
      spiel,
      get runde(): Runde | undefined {
        return spiel.scene.isActive('runde') ? (spiel.scene.getScene('runde') as Rundenszene).runde : undefined;
      },
    },
  });
}
