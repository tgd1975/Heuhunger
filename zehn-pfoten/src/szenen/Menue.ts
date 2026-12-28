import * as Phaser from 'phaser';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { zurAuswahl } from '../../../gemeinsam/rahmen/wege';
import { starteMusik } from '../../../gemeinsam/ton';
import { speichere, stand } from '../ablage';
import { Buehne } from '../darstellung/Buehne';
import { Tastatur } from '../darstellung/Tastatur';
import { hoere } from '../eingabe/ohr';
import { Menueliste, type Menuepunkt } from '../oberflaeche/Menueliste';
import { t } from '../oberflaeche/texte';
import { lektion } from '../uebung/lektionen';
import { allesGeschafft, geschafftBis, istGeschafft, naechsteLektion, schnellFrei, sturmFrei } from '../uebung/stand';
import { zurLektion } from './wege';

const TITEL = { x: 30, y: 9, abstand: 26, tasten: 10 };
const ZEILE = 12;

/** Hauptmenü. Die zehn Tasten des Titels werden grün, eine je geschaffter Lektion. Die elfte hat keine eigene. */
export class Menue extends Phaser.Scene {
  constructor() {
    super('menue');
  }

  create(): void {
    starteMusik('start');
    new Buehne(this, 128);
    new Tastatur(this, undefined, 142).zeigeStufen(geschafftBis(stand), stand.tasten);
    for (let i = 0; i < TITEL.tasten; i++) {
      this.add.sprite(TITEL.x + i * TITEL.abstand, TITEL.y, 'pfoten-titel', i + (istGeschafft(stand, i + 1) ? TITEL.tasten : 0)).setOrigin(0);
    }
    const punkte = this.punkte();
    const tafel = new Holztafel(this, 196, punkte.length * ZEILE + 9).setY(43);
    const liste = new Menueliste(tafel, 4, punkte, ZEILE);
    hoere(this, { steuer: (s) => (s === 'zurueck' ? zurAuswahl() : liste.steuer(s)) });
  }

  private punkte(): Menuepunkt[] {
    const nr = naechsteLektion(stand);
    const allesFertig = allesGeschafft(stand);
    const starte = (szene: string, daten?: object) => (): void => void this.scene.start(szene, daten);
    const weiter: Menuepunkt = allesFertig
      ? { text: () => t('menue_brief_tippen'), tue: starte('brieftippen'), erledigt: stand.geliefert }
      : { text: () => t('menue_weiter', { nr, titel: lektion(nr).titel }), tue: () => zurLektion(this, nr) };
    const frei = schnellFrei(stand);
    const sturm = sturmFrei(stand);
    return [
      weiter,
      { text: () => t('menue_lektionen'), tue: starte('lektionen') },
      { text: () => t(frei ? 'menue_schnell' : 'menue_schnell_zu'), tue: starte('schnell'), gesperrt: !frei },
      { text: () => t(sturm ? 'menue_sturm' : 'menue_sturm_zu'), tue: starte('sturm'), gesperrt: !sturm },
      { text: () => t('menue_brief'), tue: starte('brief', { nr: geschafftBis(stand), neu: false }) },
      { text: () => t('menue_tasten'), tue: starte('tasten') },
      {
        text: () => t('menue_finger', { an: t(stand.finger ? 'an' : 'aus') }),
        tue: () => {
          stand.finger = !stand.finger;
          speichere();
        },
      },
    ];
  }
}
