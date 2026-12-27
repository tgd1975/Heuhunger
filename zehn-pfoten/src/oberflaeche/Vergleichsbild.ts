import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import type { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import buehne from '../../daten/buehne.json';
import { Schriftbild } from '../darstellung/Schriftbild';
import type { Vergleich } from '../uebung/wortzeiten';
import { sekunden, t } from './texte';

const ZEILE = 17;
const WORT = 88;

/** Je Wort zwei Balken: so lange beim ersten Mal, so lange jetzt. */
export class Vergleichsbild {
  static hoehe(anzahl: number): number {
    return anzahl * ZEILE + 10;
  }

  constructor(tafel: Holztafel, x: number, y: number, b: number, vergleiche: Vergleich[]) {
    const szene = tafel.scene;
    const g = szene.add.graphics();
    tafel.add(g);
    g.fillStyle(FARBE.hell).fillRect(x, y, b, Vergleichsbild.hoehe(vergleiche.length));
    const legende = (lx: number, farbe: number, text: string): void => {
      g.fillStyle(farbe).fillRect(lx, y + 4, 5, 5);
      tafel.add(new Pixeltext(szene, lx + 8, y + 2, text, FARBE.schrift));
    };
    legende(x + 4, FARBE.holz, t('vergleich_erst'));
    legende(x + WORT, FARBE.salatDunkel, t('vergleich_jetzt'));
    const laengster = Math.max(...vergleiche.flatMap((v) => [v.erst, v.jetzt]));
    const platz = b - WORT - 24;
    vergleiche.forEach((v, i) => {
      const oben = y + 11 + i * ZEILE;
      tafel.add(new Schriftbild(szene, x + 4, oben + 1, WORT).einfarbig(v.wort, buehne.farben.tinte));
      [v.erst, v.jetzt].forEach((ms, k) => {
        const lang = Math.max(2, Math.round((platz * ms) / laengster));
        g.fillStyle(k ? FARBE.salatDunkel : FARBE.holz).fillRect(x + WORT, oben + k * 8, lang, 6);
        tafel.add(new Pixeltext(szene, x + WORT + lang + 3, oben + k * 8 - 1, sekunden(ms), FARBE.schrift));
      });
    });
  }
}
