import type * as Phaser from 'phaser';
import bilder from '../daten/bilder.json';
import { WERTE } from './welt/werte';
import { ladeGrundbilder } from '../../gemeinsam/grafik/bilder';
import { GRAFIK } from '../../gemeinsam/grafik/pfad';
import zimmer from '../daten/zimmer.json';
import { BONUS, LEVEL } from './leveldaten';

type Mass = { breite: number; hoehe: number };
const { figur, gegner, koenig, oberlurch, feder, trommel, roboter, badegast, kacheln, inhalt, fundstuecke, tueren } = bilder;
const { klein, gross } = WERTE.blase;
/** Bilder der Blasen nach Größe. „riesig“ gibt es nur mit Shampoo. */
const RADIEN = { klein: klein.radius, gross: gross.radius, huelle: WERTE.zuZweit.huelleRadius, riesig: gross.radius + WERTE.fundstuecke.shampoo.radiusMehr };
const quadrat = (seite: number): Mass => ({ breite: seite, hoehe: seite });

const BOEGEN: Record<string, Mass> = {
  muffin: figur,
  brownie: figur,
  lurch: gegner,
  hupflurch: gegner,
  flankerl: gegner,
  einzelsocke: gegner,
  kluppe: gegner,
  sockenkoenig: koenig,
  'oberlurch-0': oberlurch,
  'oberlurch-1': oberlurch,
  'oberlurch-2': oberlurch,
  feder,
  trommel: quadrat(trommel),
  inhalt: quadrat(inhalt.seite),
  fundstuecke: quadrat(fundstuecke.seite),
  tueren: zimmer.tuer,
  roboter,
  badegaeste: badegast,
  kacheln: quadrat(kacheln.groesse),
  ...Object.fromEntries(Object.entries(RADIEN).map(([name, r]) => [`blase-${name}`, quadrat(2 * r + 3)])),
  ...Object.fromEntries(Object.entries(RADIEN).map(([name, r]) => [`platzt-${name}`, quadrat(2 * r + 13)])),
};

const EINZELN = ['titel', 'menue', 'karte', 'schaum', 'abspann', ...new Set([...LEVEL, BONUS].map((l) => `bad-${l.bad}`))];

export function ladeBilder(szene: Phaser.Scene): void {
  ladeGrundbilder(szene);
  for (const name of EINZELN) szene.load.image(`hatschi-${name}`, `${GRAFIK}hatschi-${name}.png`);
  for (const [name, { breite, hoehe }] of Object.entries(BOEGEN)) {
    szene.load.spritesheet(`hatschi-${name}`, `${GRAFIK}hatschi-${name}.png`, { frameWidth: breite, frameHeight: hoehe });
  }
}

export type Figurpose = 'stehen' | 'laufen' | 'laufen2' | 'springen' | 'fallen' | 'niesen' | 'kriechen' | 'kriechen2' | 'reiten' | 'huelle' | 'jubel' | 'haube';
export type Gegnerpose = 'laufen' | 'laufen2' | 'sprung' | 'gefangen' | 'gefangen2' | 'gereizt' | 'gereizt2' | 'sauber' | 'schlaeft' | 'warnt';
export type Koenigspose = 'geht' | 'geht2' | 'duckt' | 'springt' | 'landet' | 'holt' | 'wirft' | 'benommen' | 'freut' | 'freut2';
export type Oberpose = Exclude<Koenigspose, 'holt' | 'wirft'> | 'plustert' | 'rollt';
export type Tuer = 'zu' | 'offen' | 'geschafft' | 'dunkel';

export const figurbild = (p: Figurpose): number => figur.posen.indexOf(p);
export const gegnerbild = (p: Gegnerpose): number => gegner.posen.indexOf(p);
export const koenigsbild = (p: Koenigspose): number => koenig.posen.indexOf(p);
export const oberbild = (p: Oberpose): number => oberlurch.posen.indexOf(p);
export const inhaltsbild = (was: string): number => inhalt.folge.indexOf(was);
/** -1, wenn es kein Fundstück ist */
export const fundbild = (was: string): number => fundstuecke.folge.indexOf(was);
export const tuerbild = (t: Tuer): number => tueren.indexOf(t);

/** Welches Blasenbild zu einem Radius passt. */
export function blasenbild(r: number): string {
  return Object.entries(RADIEN).sort(([, a], [, b]) => Math.abs(a - r) - Math.abs(b - r))[0][0];
}

/** Nummer einer Kachel: Reihe nach Aussehen, dann das wievielte Bild darin. */
export const kachelbild = (aussehen: string, nr: number): number => kacheln.reihen.indexOf(aussehen) * kacheln.spalten + nr;
