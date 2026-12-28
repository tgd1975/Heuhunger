import type * as Phaser from 'phaser';
import { LEVEL } from '../leveldaten';
import type { Runde } from '../szenen/wege';
import type { Spielszene } from '../szenen/Spielszene';
import type { Welt } from '../welt/Welt';

/**
 * Nur in der Entwicklung. ?level=2 springt in einen Tag, dazu &wer=brownie oder &duell=1.
 * ?tage=muffin zeigt die Auswahl der Tage. In der Konsole gibt saustall.welt die laufende Welt.
 */
export function wunschAusAdresse(): { szene: string; daten: object } | undefined {
  const frage = new URLSearchParams(location.search);
  const runde = (frage.has('duell') ? 'duell' : (frage.get('wer') ?? 'muffin')) as Runde;
  const level = Number(frage.get('level'));
  if (level >= 1 && level <= LEVEL.length) return { szene: 'spiel', daten: { runde, tag: level - 1 } };
  return frage.has('tage') ? { szene: 'menue', daten: { runde: frage.get('tage') || 'muffin' } } : undefined;
}

export function richtePruefungEin(spiel: Phaser.Game): void {
  Object.defineProperty(window, 'saustall', {
    value: {
      spiel,
      get welt(): Welt | undefined {
        return (spiel.scene.getScene('spiel') as Spielszene | null)?.welt;
      },
    },
  });
}
