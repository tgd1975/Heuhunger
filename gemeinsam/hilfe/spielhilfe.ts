import type * as Phaser from 'phaser';
import { WURZEL } from '../rahmen/wege';
import { richteHilfeEin } from './hilfe';
import type { Hilfetext } from './typen';

/** Die Hilfe über einem Spiel: Eine laufende Runde geht in ihre eigene Pause, danach steht das Spiel still. */
export function richteSpielhilfeEin(spiel: Phaser.Game, hilfe: Hilfetext): () => void {
  return richteHilfeEin(hilfe, {
    wurzel: WURZEL,
    beimOeffnen: () => {
      // Dasselbe, wie wenn jemand das Fenster wechselt.
      spiel.events.emit('blur');
      spiel.pause();
    },
    beimSchliessen: () => {
      spiel.resume();
      spiel.events.emit('focus');
    },
  });
}
