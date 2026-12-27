import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import buehne from '../../daten/buehne.json';
import tastatur from '../../daten/tastatur.json';
import werte from '../../daten/werte.json';
import { stand } from '../ablage';
import { Schriftbild } from '../darstellung/Schriftbild';
import { Tastatur } from '../darstellung/Tastatur';
import { breite } from '../darstellung/tippschrift';
import { hoere } from '../eingabe/ohr';
import { Kopfzeile } from '../oberflaeche/Kopfzeile';
import { t } from '../oberflaeche/texte';
import { gelernt } from '../uebung/lektionen';
import { naechsteLektion } from '../uebung/stand';
import { gewicht, stufe } from '../uebung/tastenwerte';
import { gross } from '../uebung/zeichen';
import { zumMenue } from './wege';

const B = 246;
const beschriftung: Record<string, string> = tastatur.beschriftung;
const { farben } = buehne;

/** Die Tastatur mit allem, was schon sitzt, und den Tasten, die noch Zuwendung brauchen. */
export class Tastenszene extends Phaser.Scene {
  constructor() {
    super('tasten');
  }

  create(): void {
    this.add.image(0, 0, 'pfoten-tisch').setOrigin(0);
    const nr = naechsteLektion(stand);
    new Tastatur(this).zeigeStufen(nr, stand.tasten);
    new Kopfzeile(this, () => zumMenue(this), t('tasten_titel'));
    hoere(this, { steuer: (s) => (s === 'zurueck' || s === 'ok') && zumMenue(this) });
    const tafel = new Holztafel(this, B, 66).setY(22);
    const geuebt = gelernt(nr).filter((n) => stand.tasten[n]);
    if (!geuebt.length) {
      tafel.schreibe(28, t('tasten_leer'));
      return;
    }
    this.legende(tafel);
    const schwach = geuebt
      .filter((n) => stufe(stand.tasten[n]) !== 'gut')
      .sort((a, b) => gewicht(stand.tasten[b]) - gewicht(stand.tasten[a]))
      .slice(0, werte.ablauf.zeigtTasten);
    if (!schwach.length) return;
    tafel.schreibe(30, t('tasten_ueben'), FARBE.tafel);
    const text = schwach.map((n) => beschriftung[n] ?? gross(n)).join(' ');
    tafel.add(new Schriftbild(this, Math.round(B / 2 - breite(text)), 40, 80).setScale(2).einfarbig(text, farben.tinte));
  }

  private legende(tafel: Holztafel): void {
    const g = this.add.graphics();
    tafel.add(g);
    let x = 12;
    for (const [farbe, name] of [[FARBE.salatDunkel, 'legende_gut'], [0xdeecaa, 'legende_kennt'], [FARBE.hell, 'legende_frei']] as const) {
      g.fillStyle(FARBE.schrift).fillRect(x, 9, 9, 9).fillStyle(farbe).fillRect(x + 1, 10, 7, 7);
      const text = new Pixeltext(this, x + 13, 9, t(name), FARBE.schrift);
      tafel.add(text);
      x += 13 + text.breite + 12;
    }
  }
}
