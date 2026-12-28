import type * as Phaser from 'phaser';
import { EBENE, OBEN } from '../ansicht';
import { kachelbild } from '../grafik';
import type { Karte } from '../welt/Karte';
import { FELD, WERTE } from '../welt/werte';

const { spalten, zeilen } = WERTE.feld;
/** Kanten einer Mauer in der Reihenfolge der Bilder: oben, unten, links, rechts. */
const KANTEN = [[0, -1], [0, 1], [-1, 0], [1, 0]];
const SCHATTEN = 4;
/** Diese Mauern gehen rundherum, sonst ist der Rand gefliest. */
const RUNDHERUM = ['holzwand', 'polster', 'stein'];

/** Kulisse, Mauern und Bretter eines Levels. */
export function baueLevelbild(szene: Phaser.Scene, karte: Karte): void {
  const { bad, brett, mauer = 'fliese' } = karte.daten;
  szene.add.image(0, 0, `hatschi-bad-${bad}`).setOrigin(0).setDepth(EBENE.kulisse);
  const kachel = (s: number, z: number, nr: number, ebene: number): void =>
    void szene.add.image(s * FELD, OBEN + z * FELD, 'hatschi-kacheln', nr).setOrigin(0).setDepth(ebene);

  for (let z = 0; z < zeilen; z++) {
    for (let s = 0; s < spalten; s++) {
      if (karte.zeichen(s, z) === '~' || (karte.zeichen(s, z) === 'k' && karte.zeichen(s - 1, z) === '~')) kachel(s, z, kachelbild('leine', 0), EBENE.bretter);
      if (karte.fest(s, z)) {
        const rand = s === 0 || s === spalten - 1 || z === 0;
        const aussehen = rand && !RUNDHERUM.includes(mauer) ? 'fliese' : mauer;
        kachel(s, z, kachelbild(aussehen, (s * 7 + z * 3) % 5 ? 0 : 1), EBENE.bretter);
        KANTEN.forEach(([ds, dz], i) => {
          if (z + dz < zeilen && z + dz >= 0 && !karte.fest(s + ds, z + dz)) kachel(s, z, kachelbild(aussehen, 2 + i), EBENE.bretter);
        });
      } else if (karte.traegt(s, z) && karte.zeichen(s, z) !== '%') {
        const [links, rechts] = [s - 1, s + 1].map((n) => karte.traegt(n, z) && karte.zeichen(n, z) !== '%');
        kachel(s, z, kachelbild(brett, !links ? 0 : !rechts ? 3 : 1 + (s % 2)), EBENE.bretter);
      }
      if (karte.traegt(s, z) && karte.zeichen(s, z) !== '%' && z + 1 < zeilen && !karte.traegt(s, z + 1)) kachel(s, z + 1, kachelbild('holz', SCHATTEN), EBENE.schatten);
    }
  }
}
