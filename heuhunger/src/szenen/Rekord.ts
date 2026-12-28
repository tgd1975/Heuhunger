import * as Phaser from 'phaser';
import { stelleAnsichtEin } from '../anzeige';
import { hintergrundtextur, ladeGrundbilder, ladeWelt, richteBilderEin } from '../../../gemeinsam/grafik/bilder';
import { steuerung, tastatur } from '../eingabe';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Meldung } from '../oberflaeche/Meldung';
import { Namenseingabe } from '../../../gemeinsam/oberflaeche/Namenseingabe';
import { Rekordtafel } from '../oberflaeche/Rekordtafel';
import { t } from '../oberflaeche/texte';
import { rekordPlatz, stand, trageRekordEin, type Listenart } from '../spielstand';
import zuZweit from '../../daten/texte/zuzweit.json';
import { klick } from '../../../gemeinsam/ton';
import { alleLevel, leveltext } from '../leveldaten';
import { geheDanach, type Danach } from './wege';

const NAMENLOS = '???';

/** Nach einem Level: Name eintragen, wenn es für die Tafel reicht, dann die Tafel zeigen. */
export class Rekord extends Phaser.Scene {
  private level = '';
  private punkte = 0;
  private danach: Danach = 'karte';
  private art: Listenart = 'allein';
  private eingabe?: Namenseingabe;
  private tafel?: Rekordtafel;

  constructor() {
    super('rekord');
  }

  init(daten: { level: string; punkte: number; danach?: Danach; art?: Listenart }): void {
    this.danach = daten.danach ?? 'karte';
    this.art = daten.art ?? 'allein';
    this.level = daten.level;
    this.punkte = daten.punkte;
    this.eingabe = this.tafel = undefined;
  }

  preload(): void {
    ladeGrundbilder(this);
    ladeWelt(this, this.welt);
  }

  create(): void {
    stelleAnsichtEin('menue');
    richteBilderEin(this);
    steuerung.leere();
    this.add.image(0, this.scale.height, hintergrundtextur(this, this.welt)).setOrigin(0, 1);
    const platz = rekordPlatz(this.level, this.punkte, this.art);
    if (platz) this.frageNamen(platz);
    else this.zeigeTafel(0);
    this.events.once('shutdown', () => this.eingabe?.schliesse());
  }

  private get welt(): string {
    return alleLevel.get(this.level)?.welt ?? 'garten';
  }

  update(): void {
    if (this.eingabe) return this.eingabe.lies(steuerung);
    if (this.tafel && steuerung.nimm('links')) this.tafel.blaettere(-1);
    if (this.tafel && steuerung.nimm('rechts')) this.tafel.blaettere(1);
    if (this.tafel && (steuerung.nimm('hoch') || steuerung.nimm('runter'))) this.tafel.wechsleListe();
    if (this.tafel && steuerung.nimmIrgendeine()) this.weiter();
  }

  private frageNamen(platz: number): void {
    const tafel = new Holztafel(this, 214, 136);
    tafel.schreibe(7, t('rekord_titel', platz));
    tafel.schreibe(19, t('dein_ergebnis', this.punkte), FARBE.tafel);
    tafel.grund.fillStyle(FARBE.holzDunkel).fillRect(20, 30, 174, 1);
    const paar = this.art === 'zuzweit';
    tafel.schreibe(35, paar ? zuZweit.wer_wart_ihr : t('rekord_name'));
    const art = { fertig: t('fertig'), knopf: 52, tippen: (an: boolean) => (tastatur.tippen = an) };
    this.eingabe = new Namenseingabe(tafel, 50, paar ? stand.nameZuZweit : stand.name, art, (name) => {
      if (name) stand[paar ? 'nameZuZweit' : 'name'] = name;
      const erreicht = trageRekordEin(this.level, { name: name || NAMENLOS, punkte: this.punkte }, this.art);
      this.eingabe = undefined;
      klick();
      steuerung.leere();
      // Erst nach dem laufenden Klick, sonst schließt derselbe Klick die Tafel wieder.
      this.time.delayedCall(0, () => {
        tafel.destroy();
        this.zeigeTafel(erreicht);
      });
    });
  }

  private zeigeTafel(platz: number): void {
    new Meldung(this, 34).zeige(`${leveltext(this.level).name}: ${t('dein_ergebnis', this.punkte)}`);
    this.tafel = new Rekordtafel(this, () => this.weiter(), platz ? { level: this.level, platz } : undefined, this.art);
  }

  private weiter(): void {
    klick();
    geheDanach(this, this.level, this.danach);
  }
}
