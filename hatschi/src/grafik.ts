import type * as Phaser from 'phaser';
import bilder from '../daten/bilder.json';
import { WERTE } from './welt/werte';
import { ladeGrundbilder } from '../../gemeinsam/grafik/bilder';
import { GRAFIK } from '../../gemeinsam/grafik/pfad';
import { LEVEL } from './leveldaten';

type Mass = { breite: number; hoehe: number };
const { figur, gegner, roboter, badegast, kacheln } = bilder;
const RADIEN = { klein: WERTE.blase.klein.radius, gross: WERTE.blase.gross.radius, huelle: WERTE.zuZweit.huelleRadius };
const quadrat = (seite: number): Mass => ({ breite: seite, hoehe: seite });

const BOEGEN: Record<string, Mass> = {
  muffin: figur,
  brownie: figur,
  lurch: gegner,
  hupflurch: gegner,
  roboter,
  badegaeste: badegast,
  kacheln: quadrat(kacheln.groesse),
  ...Object.fromEntries(Object.entries(RADIEN).map(([name, r]) => [`blase-${name}`, quadrat(2 * r + 3)])),
  ...Object.fromEntries(Object.entries(RADIEN).map(([name, r]) => [`platzt-${name}`, quadrat(2 * r + 13)])),
};

const EINZELN = ['titel', 'menue', 'schaum', ...new Set(LEVEL.map((l) => `bad-${l.bad}`))];

export function ladeBilder(szene: Phaser.Scene): void {
  ladeGrundbilder(szene);
  for (const name of EINZELN) szene.load.image(`hatschi-${name}`, `${GRAFIK}hatschi-${name}.png`);
  for (const [name, { breite, hoehe }] of Object.entries(BOEGEN)) {
    szene.load.spritesheet(`hatschi-${name}`, `${GRAFIK}hatschi-${name}.png`, { frameWidth: breite, frameHeight: hoehe });
  }
}

export type Figurpose = 'stehen' | 'laufen' | 'laufen2' | 'springen' | 'fallen' | 'niesen' | 'kriechen' | 'kriechen2' | 'reiten' | 'huelle' | 'jubel' | 'haube';
export type Gegnerpose = 'laufen' | 'laufen2' | 'sprung' | 'gefangen' | 'gefangen2' | 'gereizt' | 'gereizt2' | 'sauber';

export const figurbild = (p: Figurpose): number => figur.posen.indexOf(p);
export const gegnerbild = (p: Gegnerpose): number => gegner.posen.indexOf(p);

/** Nummer einer Kachel: Reihe nach Aussehen, dann das wievielte Bild darin. */
export const kachelbild = (aussehen: string, nr: number): number => kacheln.reihen.indexOf(aussehen) * kacheln.spalten + nr;
