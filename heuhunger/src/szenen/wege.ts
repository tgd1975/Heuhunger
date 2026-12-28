import type * as Phaser from 'phaser';
import { alleLevel, gartenNach, istGarten, naechstes, nurZuZweit, reihenfolge } from '../leveldaten';
import { aktuelleRunde } from '../runde';
import { stand, type Listenart } from '../spielstand';

/** Wohin es von einer Szene weitergeht. Namen der Szenen nur hier. */
export const SZENE = { start: 'start', karte: 'karte', level: 'level', rekord: 'rekord', abspann: 'abspann', geschichte: 'geschichte', beitritt: 'beitritt', gartenwahl: 'gartenwahl' } as const;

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

export function zumBeitritt(szene: Phaser.Scene): void {
  szene.scene.start(SZENE.beitritt);
}

export function zumGarten(szene: Phaser.Scene): void {
  szene.scene.start(SZENE.karte, { garten: true } satisfies Kartenziel);
}

export interface Geschichtsziel {
  name: 'vorspann' | 'vorspann_zuzweit' | 'garten';
  /** Dieses Level folgt danach. */
  level: string;
}

/** Wohin es nach dem Eintrag in die Bestenliste geht. */
export type Danach = 'weiter' | 'nochmal' | 'karte' | 'garten';

/** Was vor diesem Level erzählt wird, wenn man es noch nicht kennt. */
function geschichteVor(id: string): Geschichtsziel['name'] | undefined {
  if (id === reihenfolge.geschichte[0]) return 'vorspann';
  if (id === nurZuZweit[0]) return 'vorspann_zuzweit';
  return istGarten(id) ? 'garten' : undefined;
}

export function insLevel(szene: Phaser.Scene, id: string): void {
  const name = geschichteVor(id);
  if (name && !stand.gesehen.includes(name)) szene.scene.start(SZENE.geschichte, { name, level: id } satisfies Geschichtsziel);
  // Zu zweit wird vor jedem Garten gefragt, ob gemeinsam oder um die Wette.
  else if (aktuelleRunde() && istGarten(id)) szene.scene.start(SZENE.gartenwahl, { id });
  else szene.scene.start(SZENE.level, { id });
}

export function zumRekord(szene: Phaser.Scene, level: string, punkte: number, danach: Danach = 'karte', art: Listenart = 'allein'): void {
  szene.scene.start(SZENE.rekord, { level, punkte, danach, art });
}

/** Nach einem geschafften Level der Geschichte: das nächste, am Schluss der Abspann. */
export function weiterNach(szene: Phaser.Scene, id: string): void {
  const folgt = naechstes(id, aktuelleRunde() !== undefined);
  if (folgt === undefined) szene.scene.start(SZENE.abspann);
  else if (alleLevel.has(folgt)) insLevel(szene, folgt);
  else zurKarte(szene, id);
}

export function geheDanach(szene: Phaser.Scene, id: string, danach: Danach): void {
  const beet = gartenNach(id);
  if (danach === 'weiter') weiterNach(szene, id);
  else if (danach === 'nochmal') insLevel(szene, id);
  else if (danach === 'garten' && beet) insLevel(szene, beet);
  else zurKarte(szene, id);
}
