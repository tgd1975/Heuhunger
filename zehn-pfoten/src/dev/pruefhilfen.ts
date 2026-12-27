import type * as Phaser from 'phaser';
import { stand } from '../ablage';
import { lektionen } from '../uebung/lektionen';
import { TEILE } from '../uebung/stand';

/** Nur in der Entwicklung: ?bis=4 schließt Lektionen ab, ?szene=regen&nr=5 springt in eine Szene. */
export function richtePruefungEin(spiel: Phaser.Game): void {
  const wunsch = new URLSearchParams(window.location.search);
  Object.defineProperty(window, 'pfoten', { value: { spiel, stand } });
  if (wunsch.has('bis')) {
    stand.vorspann = true;
    for (const { nr } of lektionen) if (nr <= Number(wunsch.get('bis'))) stand.teile[nr] = [...TEILE];
  }
  const szene = wunsch.get('szene');
  if (!szene) return;
  const warte = window.setInterval(() => {
    if (!spiel.scene.isActive('menue') && !spiel.scene.isActive('vorspann')) return;
    window.clearInterval(warte);
    spiel.scene.getScenes(true).forEach((s) => s.scene.stop());
    spiel.scene.start(szene, { nr: Number(wunsch.get('nr') ?? 1), neu: true });
  }, 50);
}
