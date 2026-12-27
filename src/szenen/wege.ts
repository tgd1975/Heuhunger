import type * as Phaser from 'phaser';
import { alleLevel, istGarten, naechstes } from '../leveldaten';

/** Wohin es von einer Szene weitergeht. Namen der Szenen nur hier. */
export const SZENE = { start: 'start', karte: 'karte', level: 'level', rekord: 'rekord', abspann: 'abspann' } as const;

export interface Kartenziel {
  /** Zeigt den Garten statt der vier Welten. */
  garten?: boolean;
  /** Diese Station ist vorausgewählt. */
  level?: string;
}

export function zumStart(szene: Phaser.Scene): void {
  szene.scene.start(SZENE.start);
}

export function zurKarte(szene: Phaser.Scene, level?: string): void {
  szene.scene.start(SZENE.karte, { garten: level !== undefined && istGarten(level), level } satisfies Kartenziel);
}

export function zumGarten(szene: Phaser.Scene): void {
  szene.scene.start(SZENE.karte, { garten: true } satisfies Kartenziel);
}

export function insLevel(szene: Phaser.Scene, id: string): void {
  szene.scene.start(SZENE.level, { id });
}

export function zumRekord(szene: Phaser.Scene, level: string, punkte: number): void {
  szene.scene.start(SZENE.rekord, { level, punkte });
}

/** Nach einem geschafften Level der Geschichte: das nächste, am Schluss der Abspann. */
export function weiterNach(szene: Phaser.Scene, id: string): void {
  const folgt = naechstes(id);
  if (folgt === undefined) szene.scene.start(SZENE.abspann);
  else if (alleLevel.has(folgt)) insLevel(szene, folgt);
  else zurKarte(szene, id);
}
