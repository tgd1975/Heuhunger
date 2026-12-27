import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { umbrich } from '../../../gemeinsam/schrift/schrift';
import { starteMusik } from '../../../gemeinsam/ton';
import { stand } from '../ablage';
import { Buehne } from '../darstellung/Buehne';
import { Tastatur } from '../darstellung/Tastatur';
import { hoere } from '../eingabe/ohr';
import { Kopfzeile } from '../oberflaeche/Kopfzeile';
import { Menueliste } from '../oberflaeche/Menueliste';
import { t } from '../oberflaeche/texte';
import { lektion } from '../uebung/lektionen';
import { hatTeil, offenerTeil, TEILE } from '../uebung/stand';
import { insTeil, zumMenue, type Lektionsdaten } from './wege';

const B = 208;

/** Eine Lektion: was neu ist, wo es liegt, und ihre vier Teile. Die Reihenfolge ist frei. */
export class Lektionstafel extends Phaser.Scene {
  private nr = 1;

  constructor() {
    super('lektion');
  }

  init(daten: Lektionsdaten): void {
    this.nr = daten.nr;
  }

  create(): void {
    starteMusik('start');
    const { nr } = this;
    const l = lektion(nr);
    new Buehne(this);
    new Tastatur(this).zeigeGelernte(nr).zeigeHinweis(l.neu);
    new Kopfzeile(this, () => zumMenue(this), t('lektion', { nr, titel: l.titel }));
    const tafel = new Holztafel(this, B, 76).setY(19);
    tafel.schreibe(4, umbrich(l.tipp, B - 14), FARBE.tafel);
    const offen = offenerTeil(stand, nr);
    const punkte = TEILE.map((teil) => ({ text: () => t(`teil_${teil}`), tue: () => insTeil(this, nr, teil), erledigt: hatTeil(stand, nr, teil) }));
    const liste = new Menueliste(tafel, 24, punkte, 12, offen ? TEILE.indexOf(offen) : 0);
    hoere(this, { steuer: (s) => (s === 'zurueck' ? zumMenue(this) : liste.steuer(s)) });
  }
}
