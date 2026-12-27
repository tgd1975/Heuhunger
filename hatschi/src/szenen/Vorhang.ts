import * as Phaser from 'phaser';
import { BREITE, HOEHE } from '../../../gemeinsam/rahmen/spiel';
import { ANSICHT } from '../ansicht';

const SCHRITT = 32;
/** Schaum sitzt nicht in Reih und Glied. */
const unruhe = (): number => (Math.random() - 0.5) * 16;

/** Schaum quillt von unten übers Bild, dahinter wechselt die Szene, dann zergeht er wieder. */
export class Vorhang extends Phaser.Scene {
  private baelle: Phaser.GameObjects.Image[] = [];
  private zustand: 'offen' | 'schliesst' | 'oeffnet' = 'offen';

  constructor() {
    super('vorhang');
  }

  create(): void {
    for (let y = HOEHE; y >= -SCHRITT / 2; y -= SCHRITT * 0.8) {
      const versatz = this.baelle.length % 2 ? SCHRITT / 2 : 0;
      for (let x = -versatz; x <= BREITE + SCHRITT / 2; x += SCHRITT) {
        this.baelle.push(this.add.image(x + unruhe(), y + unruhe(), 'hatschi-schaum').setScale(0).setVisible(false));
      }
    }
    Phaser.Utils.Array.Shuffle([...this.baelle]).forEach((b, i) => b.setDepth(i));
    this.scene.bringToTop();
  }

  /** `tue` läuft, wenn nichts mehr zu sehen ist. */
  static wechsle(szene: Phaser.Scene, tue: () => void): void {
    const vorhang = szene.scene.get('vorhang') as Vorhang;
    if (vorhang.zustand === 'schliesst') return;
    if (vorhang.zustand === 'oeffnet') return void vorhang.time.delayedCall(80, () => Vorhang.wechsle(szene, tue));
    vorhang.zustand = 'schliesst';
    vorhang.scene.bringToTop();
    vorhang.quelle(0, 1.25, () => {
      tue();
      vorhang.zustand = 'oeffnet';
      vorhang.time.delayedCall(60, () => vorhang.quelle(1.25, 0, () => (vorhang.zustand = 'offen')));
    });
  }

  /** Von einer Größe zur anderen, unten zuerst. */
  private quelle(von: number, bis: number, fertig: () => void): void {
    const ms = ANSICHT.vorhangMs;
    for (const b of this.baelle) {
      const spaet = ((HOEHE - b.y) / HOEHE) * ms * 0.6 + Math.random() * 50;
      if (!von) b.setScale(0);
      b.setVisible(true);
      this.tweens.add({ targets: b, scale: bis && bis + Math.random() * 0.5, delay: spaet, duration: ms * 0.6, ease: bis ? 'Back.easeOut' : 'Quad.easeIn', onComplete: () => b.setVisible(bis > 0) });
    }
    this.time.delayedCall(ms * 1.25 + 60, fertig);
  }
}
