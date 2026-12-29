import { speichere, stand } from '../ablage';
import { t } from '../oberflaeche/texte';
import { Regen } from '../uebung/Regen';
import { schliesseAb } from '../uebung/stand';
import { tempo } from '../uebung/Wortfolge';
import { Blattszene } from './Blattszene';
import { zumErgebnis, zurLektion, type Lektionsdaten } from './wege';

/** Teil 3 einer Lektion: gemütlicher Salatregen mit kurzen Wörtern. */
export class Regenszene extends Blattszene {
  protected readonly name = t('teil_regen');
  protected readonly hinweise = { 0: t('regen_start'), 2: t('regen_wahl'), 5: t('regen_los'), 7: t('regen_frueh') };
  protected readonly ende = t('regen_ende');
  private nr = 1;

  constructor() {
    super('regen');
  }

  init(daten: Lektionsdaten): void {
    this.nr = daten.nr;
  }

  protected neuerRegen(): Regen {
    return new Regen(this.nr, stand.tasten, Math.random, stand.fallzeit || undefined);
  }

  protected zurueck(): void {
    stand.fallzeit = this.regen.fallzeit;
    speichere();
    zurLektion(this, this.nr);
  }

  protected schliesse(): () => void {
    const { nr } = this;
    const { punkte, gefangen, gefressen, gleich, zeichen, ms, fallzeit } = this.regen;
    const bisher = stand.regenbest[nr] ?? 0;
    stand.regenbest[nr] = Math.max(bisher, punkte);
    stand.fallzeit = fallzeit;
    const geschafft = schliesseAb(stand, nr, 'regen');
    speichere();
    return () => zumErgebnis(this, { art: 'regen', nr, gleich, zeichen, tempo: tempo(zeichen, ms), regen: { punkte, gefangen, gefressen, bisher }, geschafft });
  }
}
