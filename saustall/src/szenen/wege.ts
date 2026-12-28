import type * as Phaser from 'phaser';
import type { Wer } from '../../../gemeinsam/figuren/wer';
import { ANSICHT } from '../ansicht';

/** Eine Figur allein, oder beide gegeneinander. */
export type Runde = Wer | 'duell';

export interface Spieldaten {
  runde: Runde;
  /** Nummer des Tags, ab 0 */
  tag: number;
}

/** Kurz dunkel, dann die neue Szene. */
export function wechsle(szene: Phaser.Scene, tue: () => void): void {
  const { main } = szene.cameras;
  main.fadeOut(ANSICHT.blendeMs, 46, 40, 50);
  main.once('camerafadeoutcomplete', tue);
}

export function blendeEin(szene: Phaser.Scene): void {
  szene.cameras.main.fadeIn(ANSICHT.blendeMs, 46, 40, 50);
}

export function starteSpiel(szene: Phaser.Scene, daten: Spieldaten): void {
  wechsle(szene, () => szene.scene.start('spiel', daten));
}

export function zuDenTagen(szene: Phaser.Scene, runde: Runde): void {
  wechsle(szene, () => szene.scene.start('menue', { runde }));
}
