import type * as Phaser from 'phaser';
import { ladeGrundbilder } from '../../gemeinsam/grafik/bilder';
import { GRAFIK } from '../../gemeinsam/grafik/pfad';
import bilder from '../daten/bilder.json';
import moebel from '../daten/moebel.json';

const { ding, korb, werfer, staub, sauger, sitzt, oma, moebelhoehe } = bilder;
const EINZELN = ['zimmer-allein', 'zimmer-halb', 'zimmer-allein-nacht', 'zimmer-halb-nacht', 'zimmer-abspann', 'polster', 'menue', 'titel', 'papier', 'kram'];

export type Plan = 'allein' | 'halb';
export type Werferpose = 'weg' | 'schaut' | 'wirft';

export function ladeBilder(szene: Phaser.Scene): void {
  ladeGrundbilder(szene);
  for (const name of EINZELN) szene.load.image(`saustall-${name}`, `${GRAFIK}saustall-${name}.png`);
  const bogen = (name: string, frameWidth: number, frameHeight: number): void =>
    void szene.load.spritesheet(`saustall-${name}`, `${GRAFIK}saustall-${name}.png`, { frameWidth, frameHeight });
  for (const [name, m] of Object.entries({ dinge: ding, korb, werfer, werfer2: werfer, staub, sauger, sitzt, oma })) bogen(name, m.breite, m.hoehe);
  for (const plan of ['allein', 'halb'] as const) {
    for (const [art, h] of Object.entries(moebelhoehe)) bogen(`${art}-${plan}`, moebel[plan][art as keyof typeof moebelhoehe].b, h);
  }
}

export const dingbild = (was: string): number => ding.folge.indexOf(was);
export const omabild = (p: string): number => oma.folge.indexOf(p);
export const werferbild = (p: Werferpose): number => werfer.folge.indexOf(p);
export const moebelhoch = (art: string): number => (moebelhoehe as Record<string, number>)[art] ?? 44;
