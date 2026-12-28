import type * as Phaser from 'phaser';
import { LEVEL } from '../leveldaten';
import { merkeHinweis } from '../spielstand';
import type { Runde } from '../szenen/wege';
import type { Spielszene } from '../szenen/Spielszene';
import type { Welt } from '../welt/Welt';

/**
 * Nur in der Entwicklung. ?level=2 oder ?level=freitag springt in einen Tag, dazu &wer=brownie, &miteinander=1 oder &duell=1
 * (mit &woche=1 als Wochenspiel ab diesem Tag, die Tage davor zählen nicht). ?tage=muffin zeigt die Auswahl der Tage,
 * ?frei=1 macht dort alle offen. In der Konsole gibt saustall.welt die laufende Welt.
 * ?szene=abspann zeigt den Schluss, ?szene=bestenliste die Listen, ?szene=liste die Tafel nach der Abrechnung
 * (mit &punkte=1234, dazu &level=, &wer= oder &miteinander=1).
 */
export function wunschAusAdresse(): { szene: string; daten: object } | undefined {
  const frage = new URLSearchParams(location.search);
  const runde = (['duell', 'miteinander'].find((r) => frage.has(r)) ?? frage.get('wer') ?? 'muffin') as Runde;
  const wunsch = frage.get('level');
  const level = LEVEL.findIndex((l) => l.id === wunsch) + 1 || Number(wunsch);
  const szene = frage.get('szene');
  if (szene === 'abspann' || szene === 'bestenliste') return { szene, daten: { runde } };
  if (szene === 'liste') return { szene: 'spiel', daten: { runde, tag: (level || LEVEL.length) - 1 } };
  if (level >= 1 && level <= LEVEL.length) return { szene: 'spiel', daten: { runde, tag: level - 1, woche: runde === 'duell' && frage.has('woche') ? [] : undefined } };
  return frage.has('tage') ? { szene: 'menue', daten: { runde: frage.get('tage') || 'muffin' } } : undefined;
}

export const alleOffen = (): boolean => new URLSearchParams(location.search).has('frei');

export function richtePruefungEin(spiel: Phaser.Game): void {
  const frage = new URLSearchParams(location.search);
  if (frage.get('szene') === 'liste') zeigeListentafel(spiel, frage);
  Object.defineProperty(window, 'saustall', {
    value: {
      spiel,
      get welt(): Welt | undefined {
        return (spiel.scene.getScene('spiel') as Spielszene | null)?.welt;
      },
    },
  });
}

function zeigeListentafel(spiel: Phaser.Game, frage: URLSearchParams): void {
  // Ohne das stünde zuerst die Steuerung da.
  for (const runde of ['muffin', 'brownie', 'miteinander']) merkeHinweis(`steuerung-${runde}`);
  const warte = window.setInterval(() => {
    if (!spiel.scene.isActive('spiel')) return;
    window.clearInterval(warte);
    (spiel.scene.getScene('spiel') as Spielszene).pruefeBestenplatz(Number(frage.get('punkte') ?? 1234));
  }, 50);
}
