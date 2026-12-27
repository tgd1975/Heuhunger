import * as Phaser from 'phaser';
import zeilen from '../../daten/texte/abspann.json';
import { BREITE, HOEHE, stelleAnsichtEin } from '../anzeige';
import { bild, hintergrundtextur, ladeGrundbilder, ladeWelt, neuesBild, richteBilderEin } from '../../../gemeinsam/grafik/bilder';
import { steuerung } from '../eingabe';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Meldung } from '../oberflaeche/Meldung';
import { starteMusik } from '../../../gemeinsam/ton';
import { zumStart } from './wege';

const BODEN = HOEHE - 24;
const ZEILE_MS = 3600;

/** Angekommen: Beide hüpfen im frischen Heu, dazu ein paar Zeilen. */
export class Abspann extends Phaser.Scene {
  private nr = 0;
  private meldung!: Meldung;

  constructor() {
    super('abspann');
  }

  preload(): void {
    ladeGrundbilder(this);
    ladeWelt(this, 'kueche');
  }

  create(): void {
    stelleAnsichtEin('menue');
    richteBilderEin(this);
    starteMusik('finale');
    steuerung.leere();
    this.add.image(0, HOEHE, hintergrundtextur(this, 'kueche')).setOrigin(0, 1);
    const { textur, teil } = bild(this, 'kachel:kueche:0');
    const { textur: tief, teil: unten } = bild(this, 'kachel:kueche:1');
    for (let x = 0; x < BREITE; x += 16) {
      this.add.image(x, BODEN, textur, teil).setOrigin(0);
      this.add.image(x, BODEN + 16, tief, unten).setOrigin(0);
    }
    neuesBild(this, BREITE / 2, BODEN + 1, 'heusack').setOrigin(0.5, 1);
    for (const [x, ebene] of [[92, 4], [228, 4], [118, 12], [204, 12], [160, 13]]) {
      neuesBild(this, x, BODEN + (ebene > 10 ? 8 : 1), 'ziel_heu').setOrigin(0.5, 1).setDepth(ebene);
    }
    const muffin = new Figur(this, 'muffin', 112, BODEN - 8).setDepth(8);
    const brownie = new Figur(this, 'brownie', 210, BODEN - 8).setDepth(8).setFlipX(true);
    void this.huepfe(brownie, 3, 260);
    void this.huepfe(muffin, 1, 900);
    this.time.addEvent({ delay: 130, loop: true, callback: () => this.halm() });

    this.meldung = new Meldung(this, 30);
    this.nr = 0;
    this.naechsteZeile();
    this.time.addEvent({ delay: ZEILE_MS, loop: true, callback: () => this.naechsteZeile() });
    this.input.on('pointerup', () => this.naechsteZeile());
  }

  update(): void {
    if (steuerung.nimm('zurueck')) zumStart(this);
    else if (steuerung.nimmIrgendeine()) this.naechsteZeile();
  }

  private naechsteZeile(): void {
    if (this.nr >= zeilen.length) return zumStart(this);
    this.meldung.zeige(zeilen[this.nr++]);
  }

  /** Brownie hüpft dauernd, Muffin nur, wenn er glaubt, dass niemand schaut. */
  private async huepfe(figur: Figur, male: number, pause: number): Promise<void> {
    for (;;) {
      await figur.popcorne(male);
      figur.pose('fressen');
      await new Promise<void>((fertig) => this.time.delayedCall(pause, fertig));
      figur.setFlipX(Math.random() < 0.3 ? !figur.flipX : figur.flipX);
    }
  }

  private halm(): void {
    const halm = this.add.rectangle(Phaser.Math.Between(0, BREITE), -2, Phaser.Math.Between(2, 5), 1, FARBE.heu[Phaser.Math.Between(0, 4)]).setDepth(20);
    this.tweens.add({ targets: halm, y: BODEN + Phaser.Math.Between(0, 10), x: halm.x + Phaser.Math.Between(-30, 30), duration: Phaser.Math.Between(2200, 3800), onComplete: () => halm.destroy() });
  }
}
