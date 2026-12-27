import * as Phaser from 'phaser';
import menue from '../../daten/menue.json';
import masse from '../../daten/startbildschirm.json';
import { istGartenFrei, istZuZweitFrei, stand } from '../spielstand';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { t } from './texte';

type Punkt = { id: string; text: string; textAus?: string; gesperrt?: string };
const punkte = menue.start as Punkt[];
const { zeileErste, zeilenhoehe } = masse.menue;

export function istFrei(punkt: string): boolean {
  if (punkt === 'zuzweit') return istZuZweitFrei();
  return punkt !== 'garten' || istGartenFrei();
}

/** Das Holzschild mit dem Hauptmenü. */
export class Schild extends Phaser.GameObjects.Container {
  private auswahl = 0;
  private readonly balken: Phaser.GameObjects.Graphics;
  private readonly zeilen: Pixeltext[];

  constructor(szene: Phaser.Scene, beiWahl: (punkt: Punkt) => void, beiWechsel: () => void) {
    super(szene, masse.menue.x, masse.menue.y);
    this.add(szene.add.image(0, 0, 'start-schild').setOrigin(0));
    this.balken = szene.add.graphics();
    this.add(this.balken);
    this.zeilen = punkte.map((p, i) => new Pixeltext(szene, 17, this.zeileY(i) - 2, t(p.text), FARBE.schrift));
    this.add(this.zeilen);
    punkte.forEach((_, i) => {
      const flaeche = szene.add.zone(1, this.zeileY(i) - 4, 65, zeilenhoehe).setOrigin(0).setInteractive({ cursor: 'pointer' });
      flaeche.on('pointerover', () => this.waehle(i, beiWechsel));
      flaeche.on('pointerup', () => {
        this.waehle(i, beiWechsel);
        beiWahl(punkte[i]);
      });
      this.add(flaeche);
    });
    szene.add.existing(this);
    this.zeichne();
  }

  get gewaehlt(): Punkt {
    return punkte[this.auswahl];
  }

  bewege(schritt: number, beiWechsel: () => void): void {
    this.waehle((this.auswahl + schritt + punkte.length) % punkte.length, beiWechsel);
  }

  zeichne(): void {
    const y = this.zeileY(this.auswahl);
    this.balken.clear().fillStyle(FARBE.auswahl).fillRect(4, y - 3, 59, 11);
    this.balken.fillStyle(FARBE.salatDunkel).fillRect(7, y + 1, 7, 3).fillRect(8, y, 5, 5);
    this.balken.fillStyle(FARBE.salatHell).fillRect(8, y + 1, 5, 3);
    punkte.forEach((p, i) => {
      const frei = istFrei(p.id);
      const text = p.id === 'ton' && !stand.ton && p.textAus ? p.textAus : p.text;
      this.zeilen[i].setze(t(text), frei ? FARBE.schrift : FARBE.gesperrt);
      if (!frei) this.schloss(55, this.zeileY(i));
    });
  }

  private schloss(x: number, y: number): void {
    this.balken.fillStyle(FARBE.gesperrt).fillRect(x, y + 2, 5, 3);
    this.balken.fillRect(x + 1, y, 1, 2).fillRect(x + 3, y, 1, 2).fillRect(x + 1, y, 3, 1);
  }

  private zeileY(i: number): number {
    return zeileErste + i * zeilenhoehe;
  }

  private waehle(i: number, beiWechsel: () => void): void {
    if (i === this.auswahl) return;
    this.auswahl = i;
    this.zeichne();
    beiWechsel();
  }
}
