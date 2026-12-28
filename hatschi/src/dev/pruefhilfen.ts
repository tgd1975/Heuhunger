import type * as Phaser from 'phaser';
import { LEVEL } from '../leveldaten';
import type { Durchgang } from '../spielstand';
import type { Spielszene } from '../szenen/Spielszene';
import type { Welt } from '../welt/Welt';

/**
 * Nur in der Entwicklung. ?level=2 springt in ein Level, dazu &wer=brownie oder &zuzweit=1.
&bonus=1 geht dort ins Heu-Zimmer, &heu=HE gibt Buchstaben mit, &auftritt=1 beginnt bei Level 10 und 20 mit der Vorführung.
 * ?szene=menue, vorspann, zimmerkarte, bestenliste oder ergebnis (mit &punkte=1234). In der Konsole gibt hatschi.welt die laufende Welt.
 */
export function wunschAusAdresse(): { szene: string; daten: object } | undefined {
  const frage = new URLSearchParams(location.search);
  const durchgang = (frage.has('zuzweit') ? 'zuzweit' : (frage.get('wer') ?? 'muffin')) as Durchgang;
  const level = Number(frage.get('level'));
  if (level >= 1 && level <= LEVEL.length) return { szene: frage.has('auftritt') ? 'auftritt' : 'spiel', daten: { durchgang, level: level - 1, punkte: {}, buchstaben: frage.get('heu') ?? '', ...(frage.has('bonus') ? { bonusNach: 0 } : {}) } };
  const szene = frage.get('szene');
  const punkte = Number(frage.get('punkte')) || 0;
  return szene ? { szene, daten: { durchgang, level: 3, punkte, davonHeu: 0, summe: punkte * 3, lauf: { punkte: {}, buchstaben: '' } } } : undefined;
}

export function richtePruefungEin(spiel: Phaser.Game): void {
  Object.defineProperty(window, 'hatschi', {
    value: {
      spiel,
      get welt(): Welt | undefined {
        return (spiel.scene.getScene('spiel') as Spielszene | null)?.welt;
      },
    },
  });
}
