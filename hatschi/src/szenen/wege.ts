import type * as Phaser from 'phaser';
import type { Wer } from '../../../gemeinsam/figuren/wer';
import { auftrittVon } from '../auftritte';
import { LEVEL } from '../leveldaten';
import { buchstabenBisher, merkeGeschafft, punkteBisher, weiterBei, type Durchgang, type Punkte } from '../spielstand';
import { Vorhang } from './Vorhang';

/** Was die Spielszene wissen muss. */
export interface Spieldaten {
  durchgang: Durchgang;
  level: number;
  /** Punkte beim Eintritt ins Level. Scheitert man, geht es damit wieder los. */
  punkte: Punkte;
  /** Buchstaben von HEU beim Eintritt */
  buchstaben: string;
  /** Im Heu-Zimmer: die Punkte, die das Level davor gebracht hat */
  bonusNach?: number;
}

export interface Ergebnisdaten {
  durchgang: Durchgang;
  level: number;
  /** Punkte in diesem Level, samt Heu-Zimmer */
  punkte: number;
  davonHeu: number;
  summe: number;
  /** Damit geht es im nächsten Level weiter. */
  lauf: { punkte: Punkte; buchstaben: string };
}

export const summeVon = (p: Punkte): number => (p.muffin ?? 0) + (p.brownie ?? 0);

/** Vor den Bossen kommt zuerst ihr Auftritt. Beim nächsten Level des angefangenen Laufs geht es mit den Punkten weiter, sonst von null. */
export function starteSpiel(szene: Phaser.Scene, durchgang: Durchgang, level: number, lauf?: Ergebnisdaten['lauf']): void {
  const gemerkt = level > 0 && level === weiterBei(durchgang) ? { punkte: punkteBisher(durchgang), buchstaben: buchstabenBisher(durchgang) } : { punkte: {}, buchstaben: '' };
  const daten: Spieldaten = { durchgang, level, ...(lauf ?? gemerkt) };
  Vorhang.wechsle(szene, () => szene.scene.start(auftrittVon(LEVEL[level].id) ? 'auftritt' : 'spiel', daten));
}

/** Nach einem geschafften Level: bei HEU zuerst ins Heu-Zimmer, dann die Tafel mit dem Ergebnis. */
export function geheWeiter(szene: Phaser.Scene, daten: Spieldaten, punkte: Record<Wer, number>, buchstaben: string, heu: boolean): void {
  const { durchgang, level, bonusNach } = daten;
  const gemacht = summeVon(punkte) - summeVon(daten.punkte);
  const rest = heu || bonusNach !== undefined ? '' : buchstaben;
  merkeGeschafft(durchgang, level, punkte, rest);
  if (heu) {
    const bonus: Spieldaten = { durchgang, level, punkte: { ...punkte }, buchstaben: '', bonusNach: gemacht };
    Vorhang.wechsle(szene, () => szene.scene.start('spiel', bonus));
    return;
  }
  const ergebnis: Ergebnisdaten = { durchgang, level, punkte: gemacht + (bonusNach ?? 0), davonHeu: bonusNach === undefined ? 0 : gemacht, summe: summeVon(punkte), lauf: { punkte: { ...punkte }, buchstaben: rest } };
  Vorhang.wechsle(szene, () => szene.scene.start('ergebnis', ergebnis));
}

export function zurKarte(szene: Phaser.Scene, durchgang: Durchgang, level?: number): void {
  Vorhang.wechsle(szene, () => szene.scene.start('zimmerkarte', { durchgang, level }));
}
