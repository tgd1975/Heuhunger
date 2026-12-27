import type * as Phaser from 'phaser';

export const BREITE = 320;
export const HOEHE = 180;

/** Größte Vergrößerung, bei der jeder Spielpixel ganze Bildschirmpixel belegt. */
export function vergroesserung(): number {
  const dichte = window.devicePixelRatio || 1;
  const platz = Math.min(window.innerWidth / BREITE, window.innerHeight / HOEHE);
  return Math.max(1, Math.floor(platz * dichte)) / dichte;
}

export function passeGroesseAn(spiel: Phaser.Game): void {
  window.addEventListener('resize', () => spiel.scale.setZoom(vergroesserung()));
}
