import type * as Phaser from 'phaser';
import { LEVEL } from '../leveldaten';
import type { Durchgang } from '../spielstand';
import type { Spielszene } from '../szenen/Spielszene';
import type { Welt } from '../welt/Welt';

/**
 * Nur in der Entwicklung. ?level=2 springt in ein Level, dazu &wer=brownie oder &zuzweit=1.
 * ?szene=menue, vorspann oder schluss (mit &punkte=1234). In der Konsole gibt hatschi.welt die laufende Welt.
 */
export function wunschAusAdresse(): { szene: string; daten: object } | undefined {
  const frage = new URLSearchParams(location.search);
  const durchgang = (frage.has('zuzweit') ? 'zuzweit' : (frage.get('wer') ?? 'muffin')) as Durchgang;
  const level = Number(frage.get('level'));
  if (level >= 1 && level <= LEVEL.length) return { szene: 'spiel', daten: { durchgang, level: level - 1, punkte: {} } };
  const szene = frage.get('szene');
  const punkte = Number(frage.get('punkte')) || 0;
  return szene ? { szene, daten: { durchgang, punkte: { muffin: punkte, brownie: punkte }, rekord: true } } : undefined;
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
