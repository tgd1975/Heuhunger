import belegung from '../../daten/belegung.json';
import texte from '../../daten/texte/zuzweit.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import type { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import type { Platz } from '../eingabe/plaetze';
import type { Runde } from '../runde';
import type { Wer } from '../welt/typen';

const ZEILE = 12;
const SPALTEN: Record<Wer, number> = { muffin: 148, brownie: 230 };
/** Körpertrick und Sinn heißen je Figur anders. */
const EIGEN: Record<string, Record<Wer, string>> = {
  koerper: { muffin: 'kriechen', brownie: 'maennchen' },
  sinn: { muffin: 'schauen', brownie: 'riechen' },
};

/** Wie der Handgriff heißt, und mit welcher Taste ihn diese Figur an ihrem Platz macht. */
export function handgriffe(wer: Wer, platz: Platz): { taste: string; wirkung: string }[] {
  const namen: Record<string, string> = belegung.zuZweit.namen[platz.art];
  const eigen = texte.eigen as Record<string, Record<Wer, string>>;
  return texte.legende.map(([name, wirkung]) => ({ taste: namen[EIGEN[name]?.[wer] ?? name], wirkung: eigen[name]?.[wer] ?? wirkung }));
}

export const PAARTASTEN = { b: 276, h: 30 + texte.legende.length * ZEILE + 38 };

/** Die Tasten beider Personen nebeneinander, unter dem Kopf ihrer Figur. */
export function schreibePaartasten(tafel: Holztafel, runde: Runde): void {
  const { scene: szene, grund, b } = tafel;
  for (const wer of ['muffin', 'brownie'] as const) {
    tafel.add(neuesBild(szene, SPALTEN[wer], 25, `kopf_${wer}`).setScrollFactor(0));
  }
  texte.legende.forEach(([, wirkung], i) => {
    const y = 38 + i * ZEILE;
    if (i % 2 === 0) grund.fillStyle(FARBE.holzHell, 0.55).fillRect(6, y - 2, b - 12, ZEILE);
    tafel.add(new Pixeltext(szene, 12, y, wirkung, FARBE.tafel).fest());
    for (const wer of ['muffin', 'brownie'] as const) {
      tafel.add(new Pixeltext(szene, 0, y, handgriffe(wer, runde.plaetze[wer])[i].taste, FARBE.schrift).fest().zentriere(SPALTEN[wer]));
    }
  });
  tafel.schreibe(42 + texte.legende.length * ZEILE, texte.legende_menue, FARBE.tafel);
}
