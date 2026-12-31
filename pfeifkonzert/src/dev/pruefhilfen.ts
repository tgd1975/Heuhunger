import type * as Phaser from 'phaser';
import type { Spiel } from '../szenen/Spiel';
import { neuerStand } from '../welt/stand';
import type { Paar, Wer } from '../welt/typen';
import { STAEBE, type Welt } from '../welt/Welt';

/**
 * Nur in der Entwicklung. ?wer=muffin&raum=keller&geloest=pfiff,hut&merker=aufgeteilt&gelernt=auf,hell springt
 * hinein, &saat=1 legt die Melodien fest. „geloest=heft“ allein genügt: Was davor kommt, gilt mit.
 * In der Konsole gibt pfeifkonzert.welt die laufende Welt.
 */
export function wunschAusAdresse(): object | undefined {
  const frage = new URLSearchParams(location.search);
  const wer = frage.get('wer') as Wer | null;
  if (!wer) return undefined;
  const liste = (name: string): string[] => (frage.get(name) ?? '').split(',').filter(Boolean);
  const stand = neuerStand(Number(frage.get('saat')) || 1);
  stand.raum = frage.get('raum') ?? 'kueche';
  stand.von = frage.get('von') ?? '';
  const geloest = liste('geloest');
  stand.merker = liste('merker');
  if (geloest.includes('heft')) {
    geloest.push('pfiff', 'hut', ...STAEBE.slice(0, 3), 'klangstaebe');
    stand.merker.push('stumm', 'aufgeteilt', 'vorzimmer-begruesst');
  }
  stand.geloest = [...new Set(geloest)];
  stand.heft.gelernt = liste('gelernt') as Paar[];
  return { wer, stand };
}

export function richtePruefungEin(spiel: Phaser.Game): void {
  const szene = (): Spiel | undefined => (spiel.scene.isActive('spiel') ? (spiel.scene.getScene('spiel') as Spiel) : undefined);
  Object.defineProperty(window, 'pfeifkonzert', {
    value: {
      spiel,
      get szene() {
        return szene();
      },
      get welt(): Welt | undefined {
        return szene()?.welt;
      },
    },
  });
}
