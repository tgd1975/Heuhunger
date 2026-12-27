import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import type { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import type { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { geraeusch, klick } from '../../../gemeinsam/ton';
import type { Steuerung } from '../uebung/zeichen';

export interface Menuepunkt {
  text: () => string;
  tue: () => void;
  gesperrt?: boolean;
  /** Schon gemacht: bekommt einen Stern. */
  erledigt?: boolean;
}

/** Punkte untereinander auf einer Holztafel, für Pfeiltasten und Enter, Maus und Finger. */
export class Menueliste {
  private readonly balken: Phaser.GameObjects.Graphics;
  private readonly zeilen: Pixeltext[] = [];

  constructor(
    private readonly tafel: Holztafel,
    private readonly y: number,
    private readonly punkte: Menuepunkt[],
    private readonly zeile = 14,
    private auswahl = 0,
  ) {
    const szene = tafel.scene;
    this.balken = szene.add.graphics();
    tafel.add(this.balken);
    punkte.forEach((p, i) => {
      const oben = y + i * zeile;
      this.zeilen.push(tafel.schreibe(oben + Math.floor((zeile - 9) / 2), p.text()));
      if (p.erledigt) tafel.add(neuesBild(szene, 14, oben + Math.floor(zeile / 2), 'stern'));
      const flaeche = szene.add.zone(4, oben, tafel.b - 8, zeile).setOrigin(0).setInteractive({ cursor: 'pointer' });
      flaeche.on('pointerover', () => this.waehle(i));
      flaeche.on('pointerup', () => {
        this.waehle(i);
        this.tue();
      });
      tafel.add(flaeche);
    });
    this.zeichne();
  }

  steuer(s: Steuerung): void {
    const n = this.punkte.length;
    if (s === 'hoch') this.waehle((this.auswahl + n - 1) % n);
    if (s === 'runter') this.waehle((this.auswahl + 1) % n);
    if (s === 'ok') this.tue();
  }

  private waehle(i: number): void {
    if (i === this.auswahl) return;
    this.auswahl = i;
    klick();
    this.zeichne();
  }

  private tue(): void {
    const punkt = this.punkte[this.auswahl];
    if (punkt.gesperrt) return geraeusch('steckt');
    klick();
    punkt.tue();
    this.zeichne();
  }

  private zeichne(): void {
    this.balken.clear().fillStyle(FARBE.auswahl).fillRect(6, this.y + this.auswahl * this.zeile, this.tafel.b - 12, this.zeile - 1);
    this.punkte.forEach((p, i) => this.zeilen[i].setze(p.text(), p.gesperrt ? FARBE.gesperrt : FARBE.schrift).zentriere(this.tafel.b / 2));
  }
}
