import * as Phaser from 'phaser';
import { richteDrehschildEin } from './drehen';
import { fenstermasse, sperreZoom } from './zoom';

export const BREITE = 320;
export const HOEHE = 180;

/** Größte Vergrößerung, bei der jeder Spielpixel ganze Bildschirmpixel belegt. */
function vergroesserung(): number {
  const dichte = window.devicePixelRatio || 1;
  const { breit, hoch } = fenstermasse();
  const platz = Math.min(breit / BREITE, hoch / HOEHE);
  return Math.max(1, Math.floor(platz * dichte)) / dichte;
}

/** Ein Spiel mit 320 x 180 Pixeln, scharf vergrößert und mittig. Braucht ein Element mit der Kennung „spiel“. */
export function baueSpiel(szenen: Phaser.Types.Scenes.SceneType[]): Phaser.Game {
  sperreZoom();
  const spiel = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'spiel',
    width: BREITE,
    height: HOEHE,
    backgroundColor: '#2e2832',
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.NONE, zoom: vergroesserung() },
    scene: szenen,
  });
  window.addEventListener('resize', () => {
    spiel.scale.setZoom(vergroesserung());
    spiel.scale.refresh();
  });
  richteDrehschildEin(spiel);
  return spiel;
}
