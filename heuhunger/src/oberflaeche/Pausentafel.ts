import type * as Phaser from 'phaser';
import { stand } from '../spielstand';
import { Auswahlliste, type Listenpunkt } from './Auswahlliste';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { t } from './texte';
import { beiTonwechsel, schalteTon } from './ton';

export interface Pausenwege {
  weiter: () => void;
  nochmal: () => void;
  karte: () => void;
  tasten: () => void;
}

export class Pausentafel {
  readonly tafel: Holztafel;
  private readonly liste: Auswahlliste;

  constructor(szene: Phaser.Scene, wege: Pausenwege) {
    const punkte: Listenpunkt[] = [
      { text: () => t('weiter'), tue: wege.weiter },
      { text: () => t('nochmal'), tue: wege.nochmal },
      { text: () => t('karte'), tue: wege.karte },
      { text: () => t('tasten'), tue: wege.tasten },
      { text: () => t(stand.ton ? 'ton_an' : 'ton_aus'), tue: schalteTon },
    ];
    this.tafel = new Holztafel(szene, 96, 26 + Auswahlliste.hoehe(punkte.length));
    this.tafel.schreibe(6, t('pause'));
    this.liste = new Auswahlliste(this.tafel, 20, punkte);
    this.tafel.once('destroy', beiTonwechsel(() => this.liste.zeichne()));
  }

  aktualisiere(): void {
    this.liste.aktualisiere();
  }

  schliesse(): void {
    this.tafel.destroy();
  }
}
