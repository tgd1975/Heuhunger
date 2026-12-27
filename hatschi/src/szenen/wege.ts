import type * as Phaser from 'phaser';
import type { Wer } from '../../../gemeinsam/figuren/wer';
import { LEVEL } from '../leveldaten';
import { beendeLauf, merkeLauf, punkteBisher, type Durchgang, type Punkte } from '../spielstand';
import { Vorhang } from './Vorhang';

/** Was die Spielszene wissen muss. */
export interface Spieldaten {
  durchgang: Durchgang;
  level: number;
  /** Punkte beim Eintritt ins Level. Scheitert man, geht es damit wieder los. */
  punkte: Punkte;
}

export interface Schlussdaten {
  durchgang: Durchgang;
  punkte: Record<Wer, number>;
  rekord: boolean;
}

export function starteSpiel(szene: Phaser.Scene, durchgang: Durchgang, level: number): void {
  const daten: Spieldaten = { durchgang, level, punkte: level ? punkteBisher(durchgang) : {} };
  Vorhang.wechsle(szene, () => szene.scene.start('spiel', daten));
}

/** Nach einem geschafften Level: merken und weiter, oder zur Schlusstafel. */
export function geheWeiter(szene: Phaser.Scene, { durchgang, level }: Spieldaten, punkte: Record<Wer, number>): void {
  if (level + 1 < LEVEL.length) {
    merkeLauf(durchgang, level + 1, punkte);
    Vorhang.wechsle(szene, () => szene.scene.start('spiel', { durchgang, level: level + 1, punkte: { ...punkte } } satisfies Spieldaten));
    return;
  }
  const rekord = beendeLauf(durchgang, punkte.muffin + punkte.brownie);
  Vorhang.wechsle(szene, () => szene.scene.start('schluss', { durchgang, punkte: { ...punkte }, rekord } satisfies Schlussdaten));
}
