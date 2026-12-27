import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import { hintergrundtextur, richteBilderEin } from '../../../gemeinsam/grafik/bilder';
import { WELT } from '../grafik';
import { LEERTASTE, type Satz } from '../regeln/Satz';

/** Garten und Heuhaufen, je nach Tastensatz einer oder zwei. Liefert die Bilder vom Heu. */
export function stelleKulisseAuf(szene: Phaser.Scene, satz: Satz): Phaser.GameObjects.Image[] {
  richteBilderEin(szene);
  szene.add.image(0, ansicht.gartenY, hintergrundtextur(szene, WELT)).setOrigin(0).setDepth(ansicht.ebenen.hintergrund);
  return stelleHaufenAuf(szene, satz);
}

/** Nur das Heu mit seinen Löchern, damit das Menü beim Umschalten tauschen kann. */
export function stelleHaufenAuf(szene: Phaser.Scene, satz: Satz): Phaser.GameObjects.Image[] {
  const { haufen, lippen } = ansicht.ebenen;
  const bilder = [
    szene.add.image(0, 0, `kuckuck-haufen-${satz.heu}`).setOrigin(0).setDepth(haufen),
    szene.add.image(0, 0, `kuckuck-lippen-${satz.heu}`).setOrigin(0).setDepth(lippen),
  ];
  if (satz.mitLeertaste) {
    const [x, y] = satz.angaben[LEERTASTE].ort;
    bilder.push(szene.add.image(x, y, 'kuckuck-mulde').setDepth(haufen), szene.add.image(x, y, 'kuckuck-mulde-lippe').setDepth(lippen));
  }
  return bilder;
}
