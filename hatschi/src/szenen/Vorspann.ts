import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { geraeusch, starteMusik } from '../../../gemeinsam/ton';
import { Badegast } from '../darstellung/Badegast';
import { steuerung } from '../eingabe';
import { merkeVorspann } from '../spielstand';
import { texte } from '../texte';

const ZEILE_MS = 1700;

/** Vier Zeilen Vorgeschichte, nur beim ersten Mal. Jede Taste blättert weiter. */
export class Vorspann extends Phaser.Scene {
  private zeilen = 0;
  private naechste = 0;
  private tafel!: Holztafel;
  private gaeste: Badegast[] = [];

  constructor() {
    super('vorspann');
  }

  create(): void {
    this.zeilen = 0;
    this.naechste = 500;
    starteMusik('badetag');
    this.add.image(0, 0, 'hatschi-menue').setOrigin(0);
    this.gaeste = [new Badegast(this, 'muffin', 84, 168, 1), new Badegast(this, 'brownie', 250, 168, -1)];
    this.tafel = new Holztafel(this, 236, 74).setY(24) as Holztafel;
    this.input.on('pointerup', () => this.druecke());
    steuerung.leere();
  }

  update(_zeit: number, ms: number): void {
    steuerung.lies();
    if (steuerung.nimmIrgendeine()) this.druecke();
    if ((this.naechste -= ms) <= 0 && this.zeilen < texte.vorspann.length) this.zeigeZeile();
    this.gaeste.forEach((g) => g.zeichne(ms));
  }

  private druecke(): void {
    if (this.zeilen < texte.vorspann.length) while (this.zeilen < texte.vorspann.length) this.zeigeZeile();
    else {
      merkeVorspann();
      this.scene.start('menue');
    }
  }

  private zeigeZeile(): void {
    this.tafel.schreibe(8 + this.zeilen * 12, texte.vorspann[this.zeilen]);
    if (this.zeilen === 1) this.gaeste[0].niese();
    else geraeusch('klick');
    this.naechste = ZEILE_MS;
    if (++this.zeilen === texte.vorspann.length) this.tafel.schreibe(60, `▶ ${texte.vorspann_weiter}`, FARBE.warnung);
  }
}
