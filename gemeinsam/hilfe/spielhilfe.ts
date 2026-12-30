import type * as Phaser from 'phaser';
import { halteAn, lassWeiter } from '../rahmen/anhalten';
import { WURZEL } from '../rahmen/wege';
import { richteHilfeEin } from './hilfe';
import type { Hilfetext } from './typen';

/** Die Hilfe über einem Spiel: Eine laufende Runde geht in ihre eigene Pause, danach steht das Spiel still. */
export function richteSpielhilfeEin(spiel: Phaser.Game, hilfe: Hilfetext): () => void {
  return richteHilfeEin(hilfe, {
    wurzel: WURZEL,
    beimOeffnen: () => halteAn(spiel, 'hilfe'),
    beimSchliessen: () => lassWeiter(spiel, 'hilfe'),
  });
}
