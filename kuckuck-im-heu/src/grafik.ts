import type * as Phaser from 'phaser';
import loecher from '../daten/loecher.json';
import { ladeGrundbilder, ladeWelt } from '../../gemeinsam/grafik/bilder';
import { GRAFIK } from '../../gemeinsam/grafik/pfad';

export const WELT = 'garten';

export function ladeBilder(szene: Phaser.Scene): void {
  ladeGrundbilder(szene);
  ladeWelt(szene, WELT);
  for (const name of ['haufen', 'lippen', 'titel']) {
    if (!szene.textures.exists(`kuckuck-${name}`)) szene.load.image(`kuckuck-${name}`, `${GRAFIK}kuckuck-${name}.png`);
  }
  const boegen = { muffin: loecher.kopf, brownie: loecher.kopf, roboter: loecher.kopf, tasten: loecher.taste };
  for (const [name, { breite, hoehe }] of Object.entries(boegen)) {
    if (szene.textures.exists(`kuckuck-${name}`)) continue;
    szene.load.spritesheet(`kuckuck-${name}`, `${GRAFIK}kuckuck-${name}.png`, { frameWidth: breite, frameHeight: hoehe });
  }
}
