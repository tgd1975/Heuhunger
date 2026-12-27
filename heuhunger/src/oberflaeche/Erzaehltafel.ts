import type * as Phaser from 'phaser';
import { HOEHE } from '../anzeige';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import type { Wer } from '../welt/typen';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { umbrich } from '../../../gemeinsam/schrift/schrift';
import { t } from './texte';

const H = 50;
const Y = HOEHE - H - 2;
const KOPF = 34;
/** Rechts unten sitzt am Computer der Tonknopf. */
const RAND_RECHTS = 38;

/** Brett am unteren Rand: wer spricht, was, und wie es weitergeht. */
export class Erzaehltafel {
  private inhalt: Phaser.GameObjects.GameObject[] = [];
  private readonly breite: number;

  constructor(
    private readonly szene: Phaser.Scene,
    beiUeberspringen: () => void,
  ) {
    this.breite = szene.scale.width;
    const g = szene.add.graphics().setDepth(20);
    maleHolz(g, 2, Y, this.breite - 4, H);
    const weg = new Pixeltext(szene, 8, Y + H - 13, t('ueberspringen'), FARBE.tafel).setDepth(21);
    const weiter = new Pixeltext(szene, 0, Y + H - 13, `${t('tippen_weiter')} ▶`, FARBE.schrift).setDepth(21);
    weiter.setX(this.breite - RAND_RECHTS - weiter.breite);
    const flaeche = szene.add.zone(2, Y + H - 18, weg.breite + 14, 18).setOrigin(0).setInteractive({ cursor: 'pointer' });
    flaeche.on('pointerup', (_z: unknown, _x: unknown, _y: unknown, e: Phaser.Types.Input.EventData) => {
      e.stopPropagation();
      beiUeberspringen();
    });
  }

  zeige(text: string, wer: Wer | undefined, stelle: string): void {
    this.inhalt.forEach((o) => o.destroy());
    const x = wer ? KOPF : 12;
    this.inhalt = [
      new Pixeltext(this.szene, x, Y + 7, umbrich(text, this.breite - x - 12), FARBE.schrift).setDepth(21),
      new Pixeltext(this.szene, 0, Y + H - 13, stelle, FARBE.tafel).zentriere(this.breite / 2).setDepth(21),
    ];
    if (wer) this.inhalt.push(neuesBild(this.szene, 18, Y + 16, `kopf_${wer}`).setDepth(21));
  }
}
