import * as Phaser from 'phaser';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { starteMusik } from '../../../gemeinsam/ton';
import { Tisch } from '../darstellung/Tisch';
import { ladeBilder } from '../grafik';
import { texte } from '../texte';

const B = 236;
const H = 72;
const Y = 70;
const FEIN = window.matchMedia('(any-pointer: fine)');

export function hatMaus(): boolean {
  return FEIN.matches;
}

/** Am Handy und Tablet: ein Hinweis, bis sich eine Maus rührt. */
export class KeineMaus extends Phaser.Scene {
  constructor() {
    super('keine-maus');
  }

  preload(): void {
    ladeBilder(this);
  }

  create(): void {
    starteMusik('gehege');
    new Tisch(this);
    new Figur(this, 'muffin', 110, Y + 1).pose('schnuppern');
    new Figur(this, 'brownie', 210, Y + 1).pose('maennchen').setFlipX(true);
    new Holztafel(this, B, H).setY(Y).schreibe(10, texte.keine_maus);
    const aus = new AbortController();
    const weiter = (): void => {
      aus.abort();
      this.scene.start('vorspann');
    };
    FEIN.addEventListener('change', () => hatMaus() && weiter(), aus);
    window.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && weiter(), aus);
  }
}
