import type * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import regeln from '../../daten/regeln.json';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import type { Runde } from '../regeln/Runde';
import { mit, texte } from '../texte';

const Y = 3;
const H = 15;
const TEXT_Y = Y + 4;
const MITTE = { x: 102, b: 116 };
const LAERM_X = 268;
/** Darüber wird nicht gespielt, dort klirrt auch nichts. */
export const LEISTE_UNTEN = Y + H + 1;

/** Oben am Bild: Punkte, eine Zucchini als Uhr mit Pausezeichen und der Lärm. */
export class Leiste {
  private readonly punkte: Pixeltext;
  private readonly sekunden: Pixeltext;
  private readonly uhr: Phaser.GameObjects.Image;
  private readonly laerm: Phaser.GameObjects.Graphics;

  constructor(szene: Phaser.Scene, pausiere: () => void) {
    const { leiste } = ansicht.ebenen;
    const bretter = szene.add.graphics().setDepth(leiste);
    for (const [x, b] of [[4, 82], [MITTE.x, MITTE.b], [234, 82]]) maleHolz(bretter, x, Y, b, H);
    bretter.fillStyle(FARBE.tafel).fillRect(206, Y + 4, 2, 6).fillRect(210, Y + 4, 2, 6);
    szene.add.zone(MITTE.x, 0, MITTE.b, LEISTE_UNTEN).setOrigin(0).setInteractive().on('pointerup', pausiere);
    const text = (x: number, inhalt = '0'): Pixeltext => new Pixeltext(szene, x, TEXT_Y, inhalt, FARBE.schrift).setDepth(leiste + 1);
    this.punkte = text(10);
    this.sekunden = text(182);
    text(240, texte.laut);
    this.uhr = neuesBild(szene, 109, Y + 3, 'zucchini_0').setOrigin(0).setDepth(leiste + 1);
    this.laerm = szene.add.graphics().setDepth(leiste + 1);
  }

  zeige({ zeit, punkte, laerm }: Runde): void {
    const rest = Math.max(0, regeln.rundeMs - zeit);
    this.punkte.setze(mit(texte.punkte, punkte));
    this.sekunden.setze(String(Math.ceil(rest / 1000)));
    const { width, height } = this.uhr.frame;
    this.uhr.setCrop(0, 0, Math.ceil((width * rest) / regeln.rundeMs), height);
    this.laerm.clear();
    // Nicht nur die Farbe: Jeder Balken ist höher als der davor, die leeren sind nur Striche.
    for (let i = 0; i < regeln.laerm.grenze; i++) {
      const hoch = i < laerm ? 5 + i * 2 : 2;
      this.laerm.fillStyle(i < laerm ? FARBE.warnung : FARBE.gesperrt).fillRect(LAERM_X + i * 14, Y + 12 - hoch, 10, hoch);
    }
  }
}
