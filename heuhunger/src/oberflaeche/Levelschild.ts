import type * as Phaser from 'phaser';
import daten from '../../daten/gespraech.json';
import { istGarten, leveltext, platzVon } from '../leveldaten';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { umbrich } from '../../../gemeinsam/schrift/schrift';

const B = 200;

/** Name und Einleitung am Levelanfang. Verschwindet von selbst oder auf Tastendruck. */
export class Levelschild {
  private readonly tafel: Holztafel;
  private rest: number;

  constructor(szene: Phaser.Scene, id: string) {
    const { name, einleitung } = leveltext(id);
    this.rest = daten.schild.grundSekunden + einleitung.length * daten.schild.sekundenJeZeichen;
    const zeilen = einleitung ? umbrich(einleitung, B - 24) : [];
    this.tafel = new Holztafel(szene, B, 26 + zeilen.length * 9 + (zeilen.length ? 8 : 0));
    this.tafel.schreibe(8, istGarten(id) ? name : `${platzVon(id)}  ${name}`);
    this.tafel.grund.fillStyle(FARBE.holzDunkel).fillRect(20, 20, B - 40, 1);
    if (zeilen.length) this.tafel.schreibe(25, zeilen, FARBE.tafel);
  }

  /** Liefert false, sobald das Schild weg ist. */
  zeichne(dt: number, weg: boolean): boolean {
    this.rest = (weg ? Math.min(this.rest, 0.18) : this.rest) - dt;
    if (this.rest <= 0) {
      this.tafel.destroy();
      return false;
    }
    if (this.rest < 0.18) this.tafel.setY(this.tafel.y - Math.round(dt * 900));
    return true;
  }

  ordne(): void {
    this.tafel.mittig();
  }
}
