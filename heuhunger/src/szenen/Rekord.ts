import * as Phaser from 'phaser';
import { stelleAnsichtEin } from '../anzeige';
import { hintergrundtextur, ladeGrundbilder, ladeWelt, richteBilderEin } from '../../../gemeinsam/grafik/bilder';
import { steuerung } from '../eingabe';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Meldung } from '../oberflaeche/Meldung';
import { Namenseingabe } from '../oberflaeche/Namenseingabe';
import { Rekordtafel } from '../oberflaeche/Rekordtafel';
import { t } from '../oberflaeche/texte';
import { rekordPlatz, stand, trageRekordEin } from '../spielstand';
import { klick } from '../../../gemeinsam/ton';
import { alleLevel, leveltext } from '../leveldaten';
import { geheDanach, type Danach } from './wege';

const NAMENLOS = '???';

/** Nach einem Level: Name eintragen, wenn es für die Tafel reicht, dann die Tafel zeigen. */
export class Rekord extends Phaser.Scene {
  private level = '';
  private punkte = 0;
  private danach: Danach = 'karte';
  private eingabe?: Namenseingabe;
  private tafel?: Rekordtafel;

  constructor() {
    super('rekord');
  }

  init(daten: { level: string; punkte: number; danach?: Danach }): void {
    this.danach = daten.danach ?? 'karte';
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
    const platz = rekordPlatz(this.level, this.punkte);
    if (platz) this.frageNamen(platz);
    else this.zeigeTafel(0);
    this.events.once('shutdown', () => this.eingabe?.schliesse());
  }

  private get welt(): string {
    return alleLevel.get(this.level)?.welt ?? 'garten';
  }

  update(): void {
    if (this.eingabe) return this.eingabe.aktualisiere();
    if (this.tafel && steuerung.nimm('links')) this.tafel.blaettere(-1);
    if (this.tafel && steuerung.nimm('rechts')) this.tafel.blaettere(1);
    if (this.tafel && steuerung.nimmIrgendeine()) this.weiter();
  }

  private frageNamen(platz: number): void {
    const tafel = new Holztafel(this, 214, 136);
    tafel.schreibe(7, t('rekord_titel', platz));
    tafel.schreibe(19, t('dein_ergebnis', this.punkte), FARBE.tafel);
    tafel.grund.fillStyle(FARBE.holzDunkel).fillRect(20, 30, 174, 1);
    tafel.schreibe(35, t('rekord_name'));
    this.eingabe = new Namenseingabe(tafel, 50, stand.name, (name) => {
      if (name) stand.name = name;
      const erreicht = trageRekordEin(this.level, { name: name || NAMENLOS, punkte: this.punkte });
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
    this.tafel = new Rekordtafel(this, () => this.weiter(), platz ? { level: this.level, platz } : undefined);
  }

  private weiter(): void {
    klick();
    geheDanach(this, this.level, this.danach);
  }
}
