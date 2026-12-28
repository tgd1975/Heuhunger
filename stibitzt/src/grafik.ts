import type * as Phaser from 'phaser';
import bilder from '../daten/bilder.json';
import { ladeGrundbilder } from '../../gemeinsam/grafik/bilder';
import { GRAFIK } from '../../gemeinsam/grafik/pfad';

export function ladeBilder(szene: Phaser.Scene): void {
  ladeGrundbilder(szene);
  for (const name of ['tisch-nacht', 'tisch-hell', 'schuessel', 'titel']) {
    if (!szene.textures.exists(`stibitzt-${name}`)) szene.load.image(`stibitzt-${name}`, `${GRAFIK}stibitzt-${name}.png`);
  }
  for (const name of ['maus', 'geschirr', 'dose', 'lade', 'hilfsmaus'] as const) {
    const { breite, hoehe } = bilder[name];
    if (szene.textures.exists(`stibitzt-${name}`)) continue;
    szene.load.spritesheet(`stibitzt-${name}`, `${GRAFIK}stibitzt-${name}.png`, { frameWidth: breite, frameHeight: hoehe });
  }
}
