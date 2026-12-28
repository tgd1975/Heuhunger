import * as Phaser from 'phaser';
import farben from '../../daten/farben.json';
import griffe from '../../daten/griffe.json';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel, maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { zurAuswahl } from '../../../gemeinsam/rahmen/wege';
import { starteMusik } from '../../../gemeinsam/ton';
import { Tisch } from '../darstellung/Tisch';
import { ladeBilder } from '../grafik';
import { Auswahl } from '../oberflaeche/Auswahl';
import type { Griffart } from '../regeln/typen';
import { bestleistung, letzteNote } from '../spielstand';
import { mit, texte } from '../texte';

const B = 244;
const TAFEL_Y = 72;
const ZEILE = 25;
const GRIFFE = griffe as Griffart[];

/** Titel und die Griffe mit Bestleistung und der Note vom letzten Mal. */
export class Menue extends Phaser.Scene {
  private tisch!: Tisch;

  constructor() {
    super('menue');
  }

  preload(): void {
    ladeBilder(this);
  }

  create(daten: { griff?: Griffart }): void {
    starteMusik('gehege');
    this.tisch = new Tisch(this);
    this.add.image(160, 5, 'stibitzt-titel').setOrigin(0.5, 0);
    new Figur(this, 'muffin', 68, TAFEL_Y + 1);
    new Figur(this, 'brownie', 252, TAFEL_Y + 1).setFlipX(true).pose('maennchen');
    const tafel = new Holztafel(this, B, GRIFFE.length * ZEILE + 9).setY(TAFEL_Y);
    const felder = GRIFFE.map((griff, i) => ({ x: 5, y: 4 + i * ZEILE, b: B - 10, h: ZEILE - 1, tue: () => void this.scene.start('runde', { griff }) }));
    new Auswahl(tafel, felder, { start: Math.max(0, GRIFFE.indexOf(daten.griff ?? GRIFFE[0])), raus: zurAuswahl });
    GRIFFE.forEach((griff, i) => this.schreibeGriff(tafel, griff, felder[i].y));
    const hinweis = new Pixeltext(this, 0, 166, texte.hinweis, FARBE.schrift).zentriere(160).setDepth(1);
    maleHolz(this.add.graphics(), hinweis.x - 6, 163, hinweis.breite + 12, 14);
  }

  update(): void {
    this.tisch.aktualisiere();
  }

  private schreibeGriff(tafel: Holztafel, griff: Griffart, y: number): void {
    const { name, text } = texte.griffe[griff];
    const best = bestleistung(griff);
    const note = letzteNote(griff);
    const rechts = (dy: number, inhalt: string, farbe: number): Pixeltext => {
      const t = new Pixeltext(this, 0, y + dy, inhalt, farbe);
      return t.setX(B - 13 - t.breite);
    };
    tafel.add([new Pixeltext(this, 13, y + 4, name, FARBE.schrift), new Pixeltext(this, 13, y + 14, text, FARBE.tafel)]);
    tafel.add(rechts(4, best ? mit(texte.best, best) : texte.noch_nichts, best ? FARBE.schrift : FARBE.gesperrt));
    if (!note) return;
    const wort = rechts(14, texte.noten[note], FARBE.tafel);
    const punkt = this.add.graphics().fillStyle(FARBE.schrift).fillRect(wort.x - 11, y + 14, 7, 7);
    punkt.fillStyle(Number(farben.noten[note])).fillRect(wort.x - 10, y + 15, 5, 5);
    tafel.add([wort, punkt]);
  }
}
