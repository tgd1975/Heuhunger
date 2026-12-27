import type * as Phaser from 'phaser';
import { alleLevel } from '../leveldaten';
import { gibAllesFrei } from '../spielstand';
import type { Levelszene } from '../szenen/Levelszene';
import type { Welt } from '../welt/Welt';

/** Nur in der Entwicklung: ?level=2-2 springt hinein, ?frei=1 öffnet alles, ?szene=abspann zeigt eine Szene. */
export function richtePruefungEin(spiel: Phaser.Game): void {
  const wunsch = new URLSearchParams(window.location.search);
  if (wunsch.has('frei')) gibAllesFrei();
  Object.defineProperty(window, 'heuhunger', {
    value: {
      spiel,
      get welt(): Welt | undefined {
        return (spiel.scene.getScene('level') as Levelszene | null)?.welt;
      },
    },
  });
  const level = wunsch.get('level');
  const szene = wunsch.get('szene');
  if (!level && !szene) return;
  const springe = (): void => {
    spiel.scene.getScenes(true).forEach((s) => s.scene.stop());
    if (level && alleLevel.has(level)) spiel.scene.start('level', { id: level });
    else if (szene) spiel.scene.start(szene, { level: 'wiese', punkte: Number(wunsch.get('punkte') ?? 42), garten: wunsch.has('garten') });
  };
  // Erst wenn der Startbildschirm fertig geladen hat, sonst laden zwei Szenen dieselben Bilder.
  const warte = window.setInterval(() => {
    if (!spiel.scene.isActive('start')) return;
    window.clearInterval(warte);
    springe();
  }, 50);
}
