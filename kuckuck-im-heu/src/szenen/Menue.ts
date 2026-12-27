import * as Phaser from 'phaser';
import stufen from '../../daten/stufen.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel, maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { starteMusik } from '../../../gemeinsam/ton';
import { stelleKulisseAuf } from '../darstellung/Kulisse';
import { Zaungaeste } from '../darstellung/Zaungaeste';
import { ladeBilder } from '../grafik';
import { Auswahl } from '../oberflaeche/Auswahl';
import { bestleistung } from '../spielstand';
import { TOUCH } from '../tasten';
import { mit, texte } from '../texte';

const B = 236;
const ZEILE = 26;
const TAFEL_Y = 65;

/** Titel und die drei Stufen. */
export class Menue extends Phaser.Scene {
  private gaeste!: Zaungaeste;

  constructor() {
    super('menue');
  }

  preload(): void {
    ladeBilder(this);
  }

  create(): void {
    starteMusik('gehege');
    stelleKulisseAuf(this);
    this.add.image(160, 3, 'kuckuck-titel').setOrigin(0.5, 0).setDepth(50);
    this.gaeste = new Zaungaeste(this, TAFEL_Y + 1, { muffin: 92, brownie: 228 });

    const tafel = new Holztafel(this, B, stufen.length * ZEILE + 10);
    tafel.setY(TAFEL_Y);
    const felder = stufen.map((s, i) => ({ x: 5, y: 4 + i * ZEILE, b: B - 10, h: ZEILE - 1, tue: () => void this.scene.start('runde', { stufe: s.id }) }));
    new Auswahl(tafel, felder);
    stufen.forEach((s, i) => {
      const { name, text } = texte.stufen[s.id as keyof typeof texte.stufen];
      const y = felder[i].y + 5;
      const best = bestleistung(s.id);
      const rechts = new Pixeltext(this, 0, y, best ? mit(texte.best, best) : texte.noch_nichts, best ? FARBE.schrift : FARBE.gesperrt);
      tafel.add([new Pixeltext(this, 13, y, name, FARBE.schrift), new Pixeltext(this, 13, y + 10, text, FARBE.tafel), rechts.setX(B - 13 - rechts.breite)]);
    });
    this.schreibeHinweis(TOUCH ? texte.hinweis_touch : texte.hinweis_tastatur);
  }

  update(_zeit: number, ms: number): void {
    this.gaeste.aktualisiere(ms);
  }

  private schreibeHinweis(text: string): void {
    const zeile = new Pixeltext(this, 0, 163, text, FARBE.schrift).zentriere(134).setDepth(51);
    maleHolz(this.add.graphics().setDepth(50), zeile.x - 6, 159, zeile.breite + 12, 15);
  }
}
