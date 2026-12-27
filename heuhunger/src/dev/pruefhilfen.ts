import type * as Phaser from 'phaser';
import { beruehrung } from '../eingabe';
import { tabletplatz, tastenplaetze } from '../eingabe/plaetze';
import { alleLevel } from '../leveldaten';
import { beginneRunde } from '../runde';
import { gibAllesFrei } from '../spielstand';
import type { Levelszene } from '../szenen/Levelszene';
import type { Welt } from '../welt/Welt';
import { istNurAllein } from '../zugang';

/**
 * Nur in der Entwicklung: ?level=2-2 springt hinein, ?frei=1 öffnet alles, ?szene=abspann zeigt eine Szene.
 * &zuzweit=1 spielt mit beiden Tastenseiten, &zuzweit=pads mit zwei Gamepads, &zuzweit=tablet mit Touch-Knöpfen, &wett=1 dazu als Wettfressen.
 */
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
    const womit = wunsch.get('zuzweit');
    if (womit && !(level && istNurAllein(level))) setzeRunde(womit, wunsch.has('wett'));
    if (level && alleLevel.has(level)) spiel.scene.start('level', { id: level });
    else if (szene) spiel.scene.start(szene, { id: 'wiese', level: 'wiese', punkte: Number(wunsch.get('punkte') ?? 42), garten: wunsch.has('garten'), art: womit ? 'zuzweit' : 'allein' });
  };
  // Erst wenn der Startbildschirm fertig geladen hat, sonst laden zwei Szenen dieselben Bilder.
  const warte = window.setInterval(() => {
    if (!spiel.scene.isActive('start')) return;
    window.clearInterval(warte);
    springe();
  }, 50);
}

function setzeRunde(womit: string, wettfressen: boolean): void {
  const [links, rechts, pad1, pad2] = tastenplaetze;
  const tablet = { muffin: tabletplatz('links', beruehrung.haelften), brownie: tabletplatz('rechts', beruehrung.haelften) };
  const paar = womit === 'tablet' ? tablet : womit === 'pads' ? { muffin: pad1, brownie: pad2 } : { muffin: links, brownie: rechts };
  beginneRunde(paar).wettfressen = wettfressen;
}
