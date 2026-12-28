import * as Phaser from 'phaser';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import type { Pose } from '../../../gemeinsam/figuren/posen';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import type { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { klick, starteMusik } from '../../../gemeinsam/ton';
import { Tisch } from '../darstellung/Tisch';
import { ladeBilder } from '../grafik';
import { kenntVorspann, merkeVorspann } from '../spielstand';
import { texte } from '../texte';

const B = 268;
const H = 46;
const Y = 112;

/** Beim ersten Mal: woher die Maus kommt. */
export class Vorspann extends Phaser.Scene {
  private tisch!: Tisch;

  constructor() {
    super('vorspann');
  }

  preload(): void {
    ladeBilder(this);
  }

  create(): void {
    if (kenntVorspann()) return void this.scene.start('menue');
    starteMusik('gehege');
    this.tisch = new Tisch(this);
    const muffin = new Figur(this, 'muffin', 104, Y + 1);
    const brownie = new Figur(this, 'brownie', 216, Y + 1).setFlipX(true);
    this.add.image(160, Y - 9, 'stibitzt-maus', 0);
    const tafel = new Holztafel(this, B, H).setY(Y);
    tafel.schreibe(H - 12, texte.vorspann_weiter, FARBE.tafel);
    let zeile: Pixeltext | undefined;
    let nr = 0;
    const zeige = (): void => {
      const seite = texte.vorspann[nr++];
      if (!seite) {
        merkeVorspann();
        return void this.scene.start('menue');
      }
      zeile?.destroy();
      zeile = tafel.schreibe(9, seite.text);
      muffin.pose(seite.muffin as Pose);
      brownie.pose(seite.brownie as Pose);
    };
    zeige();
    const weiter = (): void => {
      klick();
      zeige();
    };
    this.input.on('pointerup', weiter);
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === 'Escape') nr = texte.vorspann.length;
      if (['Escape', 'Enter', 'Space'].includes(e.code)) weiter();
    });
  }

  update(): void {
    this.tisch?.aktualisiere();
  }
}
