import werte from '../../daten/werte.json';
import { speichere, stand } from '../ablage';
import { t } from '../oberflaeche/texte';
import { geschafftBis } from '../uebung/stand';
import { Sturm } from '../uebung/Sturm';
import { tempo } from '../uebung/Wortfolge';
import { Blattszene } from './Blattszene';
import { zumErgebnis, zumMenue } from './wege';

/** Salatsturm, außerhalb der Lektionen: immer schneller, immer längere Wörter, bis Muffin satt ist. */
export class Sturmszene extends Blattszene {
  protected readonly name = t('menue_sturm');
  protected readonly hinweise = { 0: t('sturm_start', { satt: werte.sturm.satt }), 4: t('sturm_schneller') };
  protected readonly ende = t('sturm_ende');

  constructor() {
    super('sturm');
  }

  protected neuerRegen(): Sturm {
    return new Sturm(geschafftBis(stand), stand.tasten, Math.random);
  }

  protected zurueck(): void {
    speichere();
    zumMenue(this);
  }

  protected schliesse(): () => void {
    const { punkte, gefangen, gefressen, gleich, zeichen, ms } = this.regen;
    const bisher = stand.sturm;
    stand.sturm = Math.max(bisher, punkte);
    speichere();
    return () => zumErgebnis(this, { art: 'sturm', nr: 0, gleich, zeichen, tempo: tempo(zeichen, ms), regen: { punkte, gefangen, gefressen, bisher } });
  }
}
