import type * as Phaser from 'phaser';
import texte from '../../daten/texte/zuzweit.json';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import type { Platz } from '../eingabe/plaetze';
import type { Wer } from '../welt/typen';
import { handgriffe } from './Paartasten';

export const KARTE = { b: 146, h: 111 };
const KOPF = 46;
const TASTE = 60;

/** Eine Hälfte der Beitrittstafel: die Figur, wo ihre Person sitzt und welche Tasten sie hat. */
export class Platzkarte {
  private readonly figur: Figur;
  private inhalt: Phaser.GameObjects.GameObject[] = [];
  private platz?: Platz;

  constructor(
    private readonly szene: Phaser.Scene,
    readonly wer: Wer,
    private readonly x: number,
    private readonly y: number,
  ) {
    const g = szene.add.graphics();
    maleHolz(g, x, y, KARTE.b, KARTE.h);
    g.fillStyle(FARBE.salatDunkel).fillRect(x + 5, y + 5, 50, KOPF - 8);
    g.fillStyle(FARBE.salatHell).fillRect(x + 6, y + 6, 48, KOPF - 14);
    this.figur = new Figur(szene, wer, x + 30, y + KOPF - 7).setFlipX(wer === 'brownie').pose('kriechen');
    this.zeige(undefined);
  }

  zeige(platz: Platz | undefined): void {
    const neu = platz !== undefined && platz !== this.platz;
    this.platz = platz;
    this.inhalt.forEach((o) => o.destroy());
    this.inhalt = [];
    this.schreibe(62, 10, this.wer === 'muffin' ? 'MUFFIN' : 'BROWNIE');
    if (!platz) {
      this.figur.pose(this.wer === 'muffin' ? 'kriechen' : 'schnuppern');
      const frage = this.schreibe(0, 72, texte.wartet, FARBE.tafel).zentriere(this.x + KARTE.b / 2);
      this.szene.tweens.add({ targets: frage, alpha: 0.35, duration: 600, yoyo: true, repeat: -1 });
      return;
    }
    this.schreibe(62, 24, platz.name, FARBE.tafel);
    const g = this.szene.add.graphics();
    this.inhalt.push(g);
    handgriffe(this.wer, platz).forEach(({ taste, wirkung }, i) => {
      const y = KOPF + 3 + i * 10;
      if (i % 2 === 0) g.fillStyle(FARBE.holzHell, 0.6).fillRect(this.x + 4, this.y + y - 1, KARTE.b - 8, 10);
      this.schreibe(8, y, taste);
      this.schreibe(TASTE + 6, y, wirkung, FARBE.tafel);
    });
    if (!neu) return;
    this.figur.pfeif();
    void this.figur.popcorne(1).then(() => this.figur.active && this.figur.pose(this.wer === 'muffin' ? 'stehen' : 'maennchen'));
  }

  private schreibe(x: number, y: number, text: string, farbe: number = FARBE.schrift): Pixeltext {
    const zeile = new Pixeltext(this.szene, this.x + x, this.y + y, text, farbe);
    this.inhalt.push(zeile);
    return zeile;
  }
}
