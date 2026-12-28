import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { geraeusch, klick, starteMusik } from '../../../gemeinsam/ton';
import type { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import buehne from '../../daten/buehne.json';
import { speichere, stand } from '../ablage';
import { Briefpapier } from '../darstellung/Briefpapier';
import { Schriftbild } from '../darstellung/Schriftbild';
import { tastentext } from '../darstellung/tastenlage';
import { hoere } from '../eingabe/ohr';
import { Kopfzeile } from '../oberflaeche/Kopfzeile';
import { t } from '../oberflaeche/texte';
import { lesbar } from '../uebung/brief';
import { gelernt, lektion, lektionen } from '../uebung/lektionen';
import { briefFrei, schliesseAb } from '../uebung/stand';
import { UMSCHALT } from '../uebung/tastenwerte';
import { klein } from '../uebung/zeichen';
import { zumErgebnis, zumMenue, zurLektion } from './wege';

/** Der Brief mit Lücken. Nach einer Lektion füllt jede neue Taste ihre Lücken selbst. */
export class Briefszene extends Phaser.Scene {
  private nr = 0;
  private neu = false;
  private tasten: string[] = [];
  private offen: string[] = [];
  private papier!: Briefpapier;
  private kopf!: Kopfzeile;
  private kappen: Schriftbild | undefined;
  private stand!: Pixeltext;

  constructor() {
    super('brief');
  }

  init(daten: { nr: number; neu: boolean }): void {
    this.nr = daten.nr;
    this.neu = daten.neu;
    // Leerzeichen fehlen im Brief nie, da gibt es nichts zu füllen.
    this.offen = daten.neu ? lektion(daten.nr).neu.filter((n) => n !== ' ') : [];
    this.tasten = gelernt(daten.neu ? daten.nr - 1 : daten.nr);
    this.kappen = undefined;
  }

  create(): void {
    starteMusik('kinderzimmer');
    this.add.image(0, 0, 'pfoten-tisch').setOrigin(0);
    this.papier = new Briefpapier(this).zeige(this.tasten);
    const zurueck = (): void => (this.neu ? zurLektion(this, this.nr) : zumMenue(this));
    this.kopf = new Kopfzeile(this, zurueck);
    if (this.neu) this.kappen = new Schriftbild(this, 0, 4, 90);
    const brett = new Holztafel(this, 190, 14).setPosition(8, 164);
    this.stand = brett.schreibe(3, ' ', FARBE.schrift);
    hoere(this, {
      zeichen: (z) => this.fuelle(klein(z)),
      steuer: (s) => {
        if (s === 'umschalt') this.fuelle(UMSCHALT);
        if (s === 'zurueck') zurueck();
        if (s === 'ok') this.weiter();
      },
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => p.y > 24 && this.weiter());
    this.zeige();
  }

  private fuelle(taste: string): void {
    if (!this.offen.includes(taste)) return;
    this.offen = this.offen.filter((o) => o !== taste);
    this.tasten.push(taste);
    this.papier.zeige(this.tasten, taste);
    geraeusch(this.offen.length ? 'leckerli' : 'fertig');
    this.zeige();
  }

  private zeige(): void {
    const anteil = lesbar(this.tasten);
    this.kopf.zeigeFortschritt(anteil);
    const prozent = t('brief_lesbar', { anteil: Math.round(anteil * 100) });
    if (this.offen.length) {
      this.kopf.schreibe(t('brief_neu'));
      const text = this.offen.map(tastentext).join(' ');
      // Die Zeile rückt nach links, damit die Tasten daneben Platz haben.
      this.kopf.rueckeNachLinks(38);
      this.kappen?.setPosition(this.kopf.ende + 6, 4).einfarbig(text, buehne.farben.folge);
      this.stand.setze(prozent).zentriere(95);
      return;
    }
    this.kappen?.male(() => {});
    const voll = this.kannTippen;
    this.kopf.schreibe(voll ? t('brief_voll') : t('teil_brief'));
    const weiter = voll ? t('brief_enter_tippen') : t('enter');
    this.stand.setze(this.nr === 0 ? t('brief_leer') : `${prozent}  ${weiter}`).zentriere(95);
  }

  private get kannTippen(): boolean {
    return this.neu ? this.nr === lektionen.length : briefFrei(stand);
  }

  private weiter(): void {
    if (this.offen.length) return;
    klick();
    if (!this.neu) {
      if (this.kannTippen) this.scene.start('brieftippen');
      else zumMenue(this);
      return;
    }
    const geschafft = schliesseAb(stand, this.nr, 'brief');
    speichere();
    zumErgebnis(this, { art: 'brief', nr: this.nr, geschafft });
  }
}
