import type * as Phaser from 'phaser';
import loecher from '../daten/loecher.json';
import { ladeGrundbilder, ladeWelt } from '../../gemeinsam/grafik/bilder';
import { SAETZE, Satz } from './regeln/Satz';
import { GRAFIK } from '../../gemeinsam/grafik/pfad';

export const WELT = 'garten';
const HEU = new Set(SAETZE.map((id) => new Satz(id).heu));
const KAPPEN = Object.fromEntries(Object.entries(loecher.kappen).map(([name, mass]) => [`taste-${name}`, mass]));

export function ladeBilder(szene: Phaser.Scene): void {
  ladeGrundbilder(szene);
  ladeWelt(szene, WELT);
  for (const name of ['titel', 'mulde', 'mulde-lippe', ...[...HEU].flatMap((h) => [`haufen-${h}`, `lippen-${h}`])]) {
    if (!szene.textures.exists(`kuckuck-${name}`)) szene.load.image(`kuckuck-${name}`, `${GRAFIK}kuckuck-${name}.png`);
  }
  const boegen = { muffin: loecher.kopf, brownie: loecher.kopf, roboter: loecher.kopf, ...KAPPEN };
  for (const [name, { breite, hoehe }] of Object.entries(boegen)) {
    if (szene.textures.exists(`kuckuck-${name}`)) continue;
    szene.load.spritesheet(`kuckuck-${name}`, `${GRAFIK}kuckuck-${name}.png`, { frameWidth: breite, frameHeight: hoehe });
  }
}
