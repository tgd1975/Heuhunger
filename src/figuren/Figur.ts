import * as Phaser from 'phaser';
import daten from '../../daten/figuren.json';
import { pfeife } from '../ton';

export type Wer = 'muffin' | 'brownie';
export type Pose = 'stehen' | 'laufen' | 'kriechen' | 'schnuppern' | 'maennchen' | 'popcornen';

const BILD = Object.fromEntries(daten.posen.map((p, i) => [p, i])) as Record<Pose, number>;

/** Ein Meerschweinchen. Position ist die Mitte der Fußlinie. */
export class Figur extends Phaser.GameObjects.Sprite {
  private readonly wer: Wer;

  constructor(szene: Phaser.Scene, wer: Wer, x: number, y: number) {
    super(szene, x, y, wer);
    this.wer = wer;
    this.setOrigin(0.5, 1);
    szene.add.existing(this);
  }

  static lade(szene: Phaser.Scene): void {
    const { breite, hoehe } = daten.bild;
    for (const wer of ['muffin', 'brownie']) {
      szene.load.spritesheet(wer, `grafik/${wer}.png`, { frameWidth: breite, frameHeight: hoehe });
    }
  }

  pose(p: Pose): this {
    return this.setFrame(BILD[p]);
  }

  pfeif(): void {
    pfeife(daten[this.wer].pfiff);
  }

  /** Läuft oder kriecht waagrecht zu x. Tempo in Pixel pro Sekunde. */
  geheZu(x: number, tempo: number, gang: 'laufen' | 'kriechen' = 'laufen'): Promise<void> {
    this.setFlipX(x < this.x);
    const y = this.y;
    return new Promise((fertig) => {
      this.scene.tweens.add({
        targets: this,
        x,
        duration: (Math.abs(x - this.x) / tempo) * 1000,
        onUpdate: () => {
          const schritt = Math.floor(this.x / 6) % 2 === 0;
          if (gang === 'laufen') this.pose(schritt ? 'laufen' : 'stehen');
          else this.setY(y);
        },
        onStart: () => this.pose(gang),
        onComplete: () => fertig(),
      });
    });
  }

  /** Springt im Bogen nach (x, y). */
  springeNach(x: number, y: number, hoehe: number, dauer: number): Promise<void> {
    const vonX = this.x;
    const vonY = this.y;
    this.pose('popcornen');
    if (x !== vonX) this.setFlipX(x < vonX);
    return new Promise((fertig) => {
      this.scene.tweens.addCounter({
        from: 0,
        to: 1,
        duration: dauer,
        onUpdate: (tween) => {
          const q = tween.getValue() ?? 1;
          this.setPosition(vonX + (x - vonX) * q, vonY + (y - vonY) * q - Math.sin(q * Math.PI) * hoehe);
        },
        onComplete: () => {
          this.setPosition(x, y);
          fertig();
        },
      });
    });
  }

  async popcorne(male = 2): Promise<void> {
    for (let i = 0; i < male; i++) await this.springeNach(this.x, this.y, 9, 320);
  }
}
