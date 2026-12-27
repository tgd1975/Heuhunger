import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import { hintergrundtextur, richteBilderEin } from '../../../gemeinsam/grafik/bilder';
import { WELT } from '../grafik';

/** Garten und Heuhaufen, in jeder Szene gleich. */
export function stelleKulisseAuf(szene: Phaser.Scene): void {
  richteBilderEin(szene);
  szene.add.image(0, ansicht.gartenY, hintergrundtextur(szene, WELT)).setOrigin(0).setDepth(ansicht.ebenen.hintergrund);
  szene.add.image(0, 0, 'kuckuck-haufen').setOrigin(0).setDepth(ansicht.ebenen.haufen);
}
