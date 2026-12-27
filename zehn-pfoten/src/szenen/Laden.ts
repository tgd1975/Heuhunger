import * as Phaser from 'phaser';
import { ladeGrundbilder, ladeWelt, richteBilderEin } from '../../../gemeinsam/grafik/bilder';
import { GRAFIK } from '../../../gemeinsam/grafik/pfad';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { BREITE } from '../../../gemeinsam/rahmen/spiel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import texte from '../../daten/texte.json';
import { stand } from '../ablage';
import { Buehne } from '../darstellung/Buehne';
import { Tastatur } from '../darstellung/Tastatur';
import { fehltTastatur, hoere } from '../eingabe/ohr';

/** Lädt alle Bilder. Fehlt die Tastatur, wartet hier ein Hinweis auf die erste Taste. */
export class Laden extends Phaser.Scene {
  constructor() {
    super('laden');
  }

  preload(): void {
    ladeGrundbilder(this);
    ladeWelt(this, 'garten');
    for (const name of ['tastatur', 'broesel', 'tisch', 'papier', 'blaetter', 'heupost']) this.load.image(`pfoten-${name}`, `${GRAFIK}pfoten-${name}.png`);
    this.load.spritesheet('pfoten-titel', `${GRAFIK}pfoten-titel.png`, { frameWidth: 26, frameHeight: 28 });
    this.load.spritesheet('pfoten-karte', `${GRAFIK}pfoten-karte.png`, { frameWidth: 60, frameHeight: 58 });
    this.load.spritesheet('pfoten-haende', `${GRAFIK}pfoten-haende.png`, { frameWidth: 30, frameHeight: 34 });
  }

  create(): void {
    richteBilderEin(this);
    if (!fehltTastatur()) return this.weiter();
    new Buehne(this);
    new Tastatur(this);
    new Pixeltext(this, 0, 16, ' ', FARBE.schrift).setze(texte.keine_tastatur, FARBE.schrift, true).zentriere(BREITE / 2);
    hoere(this, { zeichen: () => this.weiter(), steuer: () => this.weiter() });
  }

  private weiter(): void {
    this.scene.start(stand.vorspann ? 'menue' : 'vorspann');
  }
}
