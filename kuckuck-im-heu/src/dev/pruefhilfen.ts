import type * as Phaser from 'phaser';
import type { Runde } from '../regeln/Runde';
import type { Rundenszene } from '../szenen/Rundenszene';

/** Nur in der Entwicklung: window.kuckuck zeigt Prüfskripten, wer gerade herausschaut. */
export function richtePruefungEin(spiel: Phaser.Game): void {
  Object.defineProperty(window, 'kuckuck', {
    value: {
      spiel,
      get runde(): Runde | undefined {
        return spiel.scene.isActive('runde') ? (spiel.scene.getScene('runde') as Rundenszene).runde : undefined;
      },
    },
  });
}
