import type * as Phaser from 'phaser';
import type { Teil } from '../uebung/stand';
import type { Vergleich } from '../uebung/wortzeiten';

export interface Lektionsdaten {
  nr: number;
}

/** Was die Ergebnisseite wissen muss. */
export interface Ergebnisdaten {
  art: Teil | 'schnell' | 'sturm';
  nr: number;
  gleich?: number;
  zeichen?: number;
  tempo?: number;
  vergleiche?: Vergleich[];
  regen?: { punkte: number; gefangen: number; gefressen: number; bisher: number };
  rekorde?: number;
  /** Gab es beim Schnellschreiben schon Zeiten zum Vergleichen? */
  bekannt?: number;
  /** Die Lektion wurde gerade zum ersten Mal geschafft. */
  geschafft?: boolean;
}

export function zumMenue(szene: Phaser.Scene): void {
  szene.scene.start('menue');
}

export function zurLektion(szene: Phaser.Scene, nr: number): void {
  szene.scene.start('lektion', { nr });
}

export function insTeil(szene: Phaser.Scene, nr: number, teil: Teil): void {
  szene.scene.start(teil, teil === 'brief' ? { nr, neu: true } : { nr });
}

export function zumErgebnis(szene: Phaser.Scene, daten: Ergebnisdaten): void {
  szene.scene.start('ergebnis', daten);
}
