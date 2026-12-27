import * as Phaser from 'phaser';
import texte from '../../daten/texte/zuzweit.json';
import { stelleAnsichtEin } from '../anzeige';
import { hintergrundtextur, ladeGrundbilder, ladeWelt, neuesBild, richteBilderEin } from '../../../gemeinsam/grafik/bilder';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { umbrich } from '../../../gemeinsam/schrift/schrift';
import { steuerung } from '../eingabe';
import { leveltext } from '../leveldaten';
import { Auswahlliste } from '../oberflaeche/Auswahlliste';
import { aktuelleRunde } from '../runde';
import { SZENE, zurKarte } from './wege';

const B = 220;

/** Zu zweit vor einem Garten: gemeinsam ernten oder um die Wette fressen? */
export class Gartenwahl extends Phaser.Scene {
  private level = '';
  private liste!: Auswahlliste;

  constructor() {
    super('gartenwahl');
  }

  init(daten: { id: string }): void {
    this.level = daten.id;
  }

  preload(): void {
    ladeGrundbilder(this);
    ladeWelt(this, 'garten');
  }

  create(): void {
    stelleAnsichtEin('menue');
    richteBilderEin(this);
    steuerung.leere();
    this.add.image(0, this.scale.height, hintergrundtextur(this, 'garten')).setOrigin(0, 1);
    const erklaerung = [
      `${texte.gemeinsam}: ${texte.gemeinsam_text}`,
      `${texte.wettfressen}: ${texte.wettfressen_text}`,
    ].flatMap((z) => umbrich(z, B - 20));
    const tafel = new Holztafel(this, B, 48 + Auswahlliste.hoehe(3) + erklaerung.length * 9);
    tafel.schreibe(7, leveltext(this.level).name);
    tafel.schreibe(20, texte.gartenfrage, FARBE.tafel);
    tafel.add([neuesBild(this, 16, 18, 'kopf_muffin'), neuesBild(this, B - 16, 18, 'kopf_brownie').setFlipX(true)]);
    this.liste = new Auswahlliste(tafel, 36, [
      { text: () => texte.gemeinsam, tue: () => this.los(false) },
      { text: () => texte.wettfressen, tue: () => this.los(true) },
      { text: () => texte.zurueck, tue: () => zurKarte(this, this.level) },
    ]);
    tafel.schreibe(41 + Auswahlliste.hoehe(3), erklaerung, FARBE.tafel);
  }

  update(): void {
    if (steuerung.nimm('zurueck')) return zurKarte(this, this.level);
    this.liste.aktualisiere();
    steuerung.nimmIrgendeine();
  }

  private los(wettfressen: boolean): void {
    const runde = aktuelleRunde();
    if (runde) runde.wettfressen = wettfressen;
    this.scene.start(SZENE.level, { id: this.level });
  }
}
