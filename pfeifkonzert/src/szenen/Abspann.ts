import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { imSpiel } from '../../../gemeinsam/rahmen/imSpiel';
import { Pixeltext, ZEILENHOEHE } from '../../../gemeinsam/schrift/Pixeltext';
import ORTE from '../../daten/raeume/schluss.json';
import T from '../../daten/texte/schluss.json';
import { figurbild, teil } from '../darstellung/laden';
import { frischeSteuerung, menuesteuerung } from '../eingabe/menue';
import { ganzerTipp } from '../eingabe/tipp';
import { musik } from '../klang';
import type { Wer } from '../welt/typen';
import { brich } from '../welt/zeilen';

const A = ORTE.abspann;

/** Über der Stiege, bei Nacht: Die beiden fressen Heu, hinter der Tür steigen Zs auf, und daneben kommt Zeile um Zeile. */
export class Abspann extends Phaser.Scene {
  private zs!: Phaser.GameObjects.Image;
  private weiter!: Pixeltext;
  /** Jede Zeile mit dem Dunkel dahinter, sonst geht sie in Bildern und Stufen unter. */
  private zeilen: { text: Pixeltext; grund: Phaser.GameObjects.Rectangle }[] = [];
  private zeit = 0;

  constructor() {
    super('abspann');
  }

  create(daten: { wer: Wer }): void {
    imSpiel(false);
    frischeSteuerung();
    musik.spiele('schluss');
    this.zeit = 0;
    if (this.textures.exists('pk-stiege')) this.add.image(0, 0, 'pk-stiege').setOrigin(0);
    else this.cameras.main.setBackgroundColor('#1c1a2c');

    const ding = (name: string, zustand: string, [x, y]: number[]): Phaser.GameObjects.Image => {
      const t = teil(this, name, zustand);
      return this.add.image(x, y, t.textur, t.rahmen).setOrigin(0.5, 1);
    };
    ding('tuer-stiege', 'zu', A.tuer);
    ding('lampion', 'brennt', A.lampion);
    this.zs = ding('zzz', '1', A.zzz);
    // Wer seinen Hut hergegeben hat, sitzt ohne da.
    const sitzt = (wer: Wer, pose: string, [x, y]: number[], blick: number): void => {
      const t = figurbild(this, wer, pose);
      this.add.image(x, y, t.textur, t.nr).setOrigin(0.5, 1).setFlipX(blick < 0);
    };
    sitzt('muffin', daten.wer === 'muffin' ? 'ohne-fressen' : 'fressen', A.muffin, 1);
    sitzt('brownie', 'fressen', A.brownie, -1);

    let y = A.text_y;
    this.zeilen = T.abspann.map((text, i) => {
      const umbrochen = brich(text, A.zeichen);
      const zeile = new Pixeltext(this, 0, y, ' ', i ? FARBE.hell : FARBE.gold);
      zeile.setze(umbrochen, i ? FARBE.hell : FARBE.gold, true).zentriere(A.text_x);
      const hoch = umbrochen.length * ZEILENHOEHE;
      const grund = this.add.rectangle(zeile.x - 3, y - 2, zeile.breite + 6, hoch + 2, FARBE.blaseRand, 0.7).setOrigin(0);
      // Der Text ist vor seinem Grund da und muss darüber.
      zeile.setDepth(1);
      y += hoch + 4;
      return { text: zeile, grund };
    });
    this.weiter = new Pixeltext(this, 0, 170, '▶', FARBE.gold);
    this.weiter.zentriere(310).setVisible(false);
    // Erst beim Loslassen, sonst trifft es die Figurenwahl dahinter.
    ganzerTipp(this.input, () => this.druecke());
  }

  /** Alle Zeilen da? Sonst kommen sie auf einen Druck sofort. */
  private get fertig(): boolean {
    return this.zeit >= (this.zeilen.length - 1) * A.sekunden_je_zeile * 1000;
  }

  private druecke(): void {
    if (this.fertig) this.scene.start('wahl');
    else this.zeit = this.zeilen.length * A.sekunden_je_zeile * 1000;
  }

  override update(_zeit: number, delta: number): void {
    const s = menuesteuerung();
    s.lies();
    if (s.nimmIrgendeine()) return this.druecke();
    this.zeit += delta;
    const sichtbar = 1 + Math.floor(this.zeit / (A.sekunden_je_zeile * 1000));
    this.zeilen.forEach((z, i) => {
      z.text.setVisible(i < sichtbar);
      z.grund.setVisible(i < sichtbar);
    });
    const t = teil(this, 'zzz', `${1 + (Math.floor(this.zeit / 650) % 3)}`);
    this.zs.setTexture(t.textur, t.rahmen);
    this.weiter.setVisible(this.fertig && Math.floor(this.zeit / 400) % 3 !== 2);
  }
}
