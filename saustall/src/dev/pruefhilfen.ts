import type * as Phaser from 'phaser';
import { LEVEL } from '../leveldaten';
import type { Runde } from '../szenen/wege';
import type { Spielszene } from '../szenen/Spielszene';
import type { Welt } from '../welt/Welt';

/**
 * Nur in der Entwicklung. ?level=2 oder ?level=freitag springt in einen Tag, dazu &wer=brownie, &miteinander=1 oder &duell=1
 * (mit &woche=1 als Wochenspiel ab diesem Tag, die Tage davor zählen nicht). ?tage=muffin zeigt die Auswahl der Tage,
 * ?frei=1 macht dort alle offen. In der Konsole gibt saustall.welt die laufende Welt.
 */
export function wunschAusAdresse(): { szene: string; daten: object } | undefined {
  const frage = new URLSearchParams(location.search);
  const runde = (['duell', 'miteinander'].find((r) => frage.has(r)) ?? frage.get('wer') ?? 'muffin') as Runde;
  const wunsch = frage.get('level');
  const level = LEVEL.findIndex((l) => l.id === wunsch) + 1 || Number(wunsch);
  if (level >= 1 && level <= LEVEL.length) return { szene: 'spiel', daten: { runde, tag: level - 1, woche: runde === 'duell' && frage.has('woche') ? [] : undefined } };
  return frage.has('tage') ? { szene: 'menue', daten: { runde: frage.get('tage') || 'muffin' } } : undefined;
}

export const alleOffen = (): boolean => new URLSearchParams(location.search).has('frei');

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
