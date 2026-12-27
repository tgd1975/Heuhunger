import * as Phaser from 'phaser';
import { steuerung } from '../eingabe';
import { klick } from '../../../gemeinsam/ton';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import type { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import type { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';

export interface Listenpunkt {
  text: () => string;
  tue: () => void;
}

const ZEILE = 16;

/** Untereinander stehende Punkte auf einer Tafel: Tasten, Gamepad, Maus und Finger. */
export class Auswahlliste {
  static hoehe(anzahl: number): number {
    return anzahl * ZEILE;
  }

  private auswahl = 0;
  private readonly balken: Phaser.GameObjects.Graphics;
  private readonly zeilen: Pixeltext[] = [];

  constructor(
    private readonly tafel: Holztafel,
    private readonly y: number,
    private readonly punkte: Listenpunkt[],
  ) {
    const szene = tafel.scene;
    this.balken = szene.add.graphics().setScrollFactor(0);
    tafel.add(this.balken);
    punkte.forEach((p, i) => {
      this.zeilen.push(tafel.schreibe(y + i * ZEILE + 3, p.text()));
      const flaeche = szene.add.zone(4, y + i * ZEILE, tafel.b - 8, ZEILE).setOrigin(0).setScrollFactor(0);
      flaeche.setInteractive({ cursor: 'pointer' });
      flaeche.on('pointerover', () => this.waehle(i));
      flaeche.on('pointerup', () => {
        this.waehle(i);
        this.tue();
      });
      tafel.add(flaeche);
    });
    this.zeichne();
  }

  aktualisiere(): void {
    if (steuerung.nimm('hoch')) this.waehle((this.auswahl + this.punkte.length - 1) % this.punkte.length);
    if (steuerung.nimm('runter')) this.waehle((this.auswahl + 1) % this.punkte.length);
    if (steuerung.nimm('ok')) this.tue();
  }

  private tue(): void {
    steuerung.leere();
    klick();
    this.punkte[this.auswahl].tue();
    if (this.tafel.active) this.zeichne();
  }

  private waehle(i: number): void {
    if (i === this.auswahl) return;
    this.auswahl = i;
    klick();
    this.zeichne();
  }

  zeichne(): void {
    const oben = this.y + this.auswahl * ZEILE;
    this.balken.clear().fillStyle(FARBE.auswahl).fillRect(6, oben, this.tafel.b - 12, ZEILE - 1);
    this.punkte.forEach((p, i) => this.zeilen[i].setze(p.text()).zentriere(this.tafel.b / 2));
  }
}
