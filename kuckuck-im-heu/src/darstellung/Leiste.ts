import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import regeln from '../../daten/regeln.json';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { mit, texte } from '../texte';

const Y = 3;
const H = 15;
const TEXT_Y = Y + 4;
const MITTE = { x: 102, b: 116 };

/** Oben am Bild: Punkte, eine Zucchini als Uhr mit Pausezeichen und die Serie. */
export class Leiste {
  private readonly punkte: Pixeltext;
  private readonly serie: Pixeltext;
  private readonly sekunden: Pixeltext;
  private readonly uhr: Phaser.GameObjects.Image;

  constructor(szene: Phaser.Scene, pausiere: () => void) {
    const { leiste } = ansicht.ebenen;
    const bretter = szene.add.graphics().setDepth(leiste);
    for (const [x, b] of [[4, 82], [MITTE.x, MITTE.b], [234, 82]]) maleHolz(bretter, x, Y, b, H);
    bretter.fillStyle(FARBE.tafel).fillRect(206, Y + 4, 2, 6).fillRect(210, Y + 4, 2, 6);
    // Wer keine Tastatur hat, tippt zum Pausieren auf die Uhr.
    szene.add.zone(MITTE.x, 0, MITTE.b, Y + H + 3).setOrigin(0).setInteractive({ cursor: 'pointer' }).on('pointerup', pausiere);
    const text = (x: number): Pixeltext => new Pixeltext(szene, x, TEXT_Y, '0', FARBE.schrift).setDepth(leiste + 1);
    this.punkte = text(10);
    this.serie = text(240);
    this.sekunden = text(182);
    this.uhr = neuesBild(szene, 109, Y + 3, 'zucchini_0').setOrigin(0).setDepth(leiste + 1);
  }

  zeige(zeit: number, punkte: number, serie: number): void {
    const rest = Math.max(0, regeln.rundeMs - zeit);
    this.punkte.setze(mit(texte.punkte, punkte));
    this.serie.setze(mit(texte.serie, serie), serie >= ansicht.serieFeierAlle ? FARBE.warnung : FARBE.schrift);
    this.sekunden.setze(String(Math.ceil(rest / 1000)));
    const { width, height } = this.uhr.frame;
    this.uhr.setCrop(0, 0, Math.ceil((width * rest) / regeln.rundeMs), height);
  }
}
