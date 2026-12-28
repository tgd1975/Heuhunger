import type * as Phaser from 'phaser';
import { ANSICHT, EBENE, OBEN } from '../ansicht';
import { figurbild, fundbild, type Figurpose } from '../grafik';
import type { Spielfigur } from '../welt/Spielfigur';

type Anlass = 'niesen' | 'springen' | 'landen' | 'hupfen';

/** Eine Spielfigur im Bild: Pose, Blickrichtung, Strecken und Stauchen. */
export class Figurbild {
  readonly bild: Phaser.GameObjects.Sprite;
  /** Fährt auf dem Rücken mit, solange die Figur sie hat. */
  private readonly ente: Phaser.GameObjects.Sprite;
  private breit = 1;
  private hoch = 1;
  private niest = 0;
  private reitet = 0;
  private weg = 0;

  constructor(
    szene: Phaser.Scene,
    readonly figur: Spielfigur,
  ) {
    this.bild = szene.add.sprite(0, 0, `hatschi-${figur.wer}`).setOrigin(0.5, 1).setDepth(EBENE.figuren);
    this.ente = szene.add.sprite(0, 0, 'hatschi-fundstuecke', fundbild('ente')).setOrigin(0.5, 1).setDepth(EBENE.figuren + 1);
  }

  strecke(anlass: Anlass): void {
    [this.breit, this.hoch] = ANSICHT.streckung[anlass];
    if (anlass === 'niesen') this.niest = ANSICHT.niesPose;
    if (anlass === 'hupfen') this.reitet = 26;
  }

  /** `zeit` zählt Bilder, `jubelt` nach dem letzten Lurch. */
  zeichne(zeit: number, jubelt: boolean): void {
    const { figur: f, bild } = this;
    if (this.niest > 0) this.niest--;
    if (this.reitet > 0) this.reitet--;
    const q = ANSICHT.streckung.rueckkehr;
    this.breit = 1 + (this.breit - 1) * q;
    this.hoch = 1 + (this.hoch - 1) * q;
    const blinkt = f.unverwundbar > 0 && Math.floor(zeit / ANSICHT.blinkTakt) % 2 === 0;
    bild.setVisible(f.zustand !== 'draussen' && !blinkt);
    bild.setFrame(figurbild(this.pose(zeit, jubelt)));
    bild.setFlipX(f.blick < 0);
    bild.setScale(this.breit, this.hoch);
    let y = f.y;
    let dreh = 0;
    if (f.zustand === 'purzelt') {
      // Im hohen Bogen einmal um die eigene Achse
      const t = f.uhr;
      y = f.y - 26 * Math.sin((Math.min(t, 34) / 34) * Math.PI);
      dreh = Math.round((t / 34) * 8) * 45 * f.blick;
    } else if (f.zustand === 'huelle') dreh = Math.round(Math.sin(zeit * 0.18) * 2) * 8;
    // Beim Drehen um die Mitte statt um die Füße
    bild.setOrigin(0.5, dreh ? 0.7 : 1);
    bild.setAngle(dreh);
    bild.setPosition(Math.round(f.x), Math.round(y) + OBEN - (dreh ? 8 : 0));
    this.ente.setVisible(f.ente && bild.visible && !dreh).setFlipX(f.blick < 0);
    this.ente.setPosition(Math.round(f.x) - f.blick * 4, Math.round(y) - f.hoehe + OBEN + (Math.abs(f.vx) > 0.2 && zeit % 12 < 6 ? 1 : 0));
    // Shampoo schillert, der Schwamm macht gelb um die Nase.
    const farbe = f.shampoo > 0 && zeit % 16 < 5 ? 0xffc0e0 : f.schwamm > 0 && zeit % 16 > 10 ? 0xfff0a0 : 0xffffff;
    bild.setTint(farbe);
  }

  private pose(zeit: number, jubelt: boolean): Figurpose {
    const f = this.figur;
    if (f.zustand === 'huelle' || f.zustand === 'purzelt') return 'huelle';
    if (f.kriecht) {
      this.weg += Math.abs(f.vx);
      return Math.floor(this.weg / ANSICHT.laufTakt) % 2 ? 'kriechen2' : 'kriechen';
    }
    if (this.niest > 0) return 'niesen';
    if (!f.amBoden) return this.reitet > 0 ? 'reiten' : f.vy < 0.4 ? 'springen' : 'fallen';
    if (Math.abs(f.vx) > 0.15) {
      this.weg += Math.abs(f.vx);
      return (['laufen', 'stehen', 'laufen2', 'stehen'] as const)[Math.floor(this.weg / ANSICHT.laufTakt) % 4];
    }
    if (!jubelt) return 'stehen';
    return Math.floor(zeit / 14) % 2 ? 'jubel' : 'haube';
  }
}
