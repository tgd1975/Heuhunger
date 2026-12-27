import * as Phaser from 'phaser';
import { BREITE, HOEHE, passeGroesseAn, vergroesserung } from './anzeige';
import { Startbildschirm } from './szenen/Startbildschirm';

const spiel = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'spiel',
  width: BREITE,
  height: HOEHE,
  backgroundColor: '#2e2832',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.NONE, zoom: vergroesserung() },
  scene: [Startbildschirm],
});

passeGroesseAn(spiel);
