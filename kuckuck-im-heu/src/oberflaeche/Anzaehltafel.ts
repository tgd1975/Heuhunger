import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { klick } from '../../../gemeinsam/ton';

const H = 21;
const Y = 21;
const ZAHL_B = 24;

/** Zählt drei, zwei, eins auf einem Brett über dem Heuhaufen. Löcher und Tasten bleiben zu sehen. */
export function zaehleAn(szene: Phaser.Scene, text: string, fertig: () => void): void {
  const zeile = new Pixeltext(szene, 8, 7, text, FARBE.schrift);
  const b = zeile.breite + 14 + ZAHL_B;
  const brett = szene.add.graphics();
  maleHolz(brett, 0, 0, b, H);
  const ziffer = new Pixeltext(szene, b - ZAHL_B + 5, 3, ' ', FARBE.warnung).setScale(2);
  const tafel = szene.add.container(Math.round((szene.scale.width - b) / 2), Y, [brett, zeile, ziffer]).setDepth(ansicht.ebenen.zahlen);
  let zahl = 3;
  const weiter = (): void => {
    if (zahl === 0) {
      tafel.destroy();
      return fertig();
    }
    klick();
    ziffer.setze(String(zahl--));
    szene.time.delayedCall(ansicht.bereitMs, weiter);
  };
  weiter();
}
