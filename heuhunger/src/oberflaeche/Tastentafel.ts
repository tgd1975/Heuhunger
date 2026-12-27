import type * as Phaser from 'phaser';
import legende from '../../daten/texte/legende.json';
import { steuerung } from '../eingabe';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import type { Runde } from '../runde';
import { PAARTASTEN, schreibePaartasten } from './Paartasten';
import { t } from './texte';

const B = 230;
const ZEILE = 11;
const SPALTE = 98;

/** Alle Tasten des zuletzt benutzten Geräts, zu zweit die von beiden Plätzen. Jede Taste und jeder Tipp schließt sie wieder. */
export class Tastentafel {
  readonly tafel: Holztafel;

  constructor(szene: Phaser.Scene, beiSchliessen: () => void, runde?: Runde) {
    const zeilen = runde ? [] : legende[steuerung.letztes];
    this.tafel = runde ? new Holztafel(szene, PAARTASTEN.b, PAARTASTEN.h) : new Holztafel(szene, B, 40 + zeilen.length * ZEILE);
    this.tafel.setDepth(950);
    this.tafel.schreibe(6, t('steuerung'));
    zeilen.forEach(([taste, wirkung], i) => {
      const y = 22 + i * ZEILE;
      if (i % 2 === 0) this.tafel.grund.fillStyle(FARBE.holzHell, 0.55).fillRect(6, y - 2, B - 12, ZEILE);
      this.tafel.add(new Pixeltext(szene, 12, y, taste, FARBE.schrift).fest());
      this.tafel.add(new Pixeltext(szene, SPALTE + 12, y, wirkung, FARBE.tafel).fest());
    });
    if (runde) schreibePaartasten(this.tafel, runde);
    this.tafel.schreibe(this.tafel.h - 13, t('zurueck'));
    // Größer als jedes Bild, damit ein Tipp irgendwohin schließt und nichts darunter trifft.
    const flaeche = szene.add.zone(-200, -200, 800, 700).setOrigin(0).setScrollFactor(0).setInteractive();
    flaeche.on('pointerup', beiSchliessen);
    this.tafel.add(flaeche);
  }
}
