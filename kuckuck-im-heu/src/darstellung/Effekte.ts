import * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import loecher from '../../daten/loecher.json';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { textbreite } from '../../../gemeinsam/schrift/schrift';
import { schreibeGross } from '../oberflaeche/grossschrift';
import type { Taste } from '../regeln/typen';

const S = ansicht.salat;
const E = ansicht.ebenen;

/** Kurzlebiges: fliegender Salat, Herzen, Staub und aufsteigende Zahlen. */
export class Effekte {
  constructor(private readonly szene: Phaser.Scene) {}

  /** Ein Salatblatt fliegt von der Taste zum Mund. */
  fuettere(t: Taste): void {
    const [x, y] = loecher.orte[t];
    const salat = neuesBild(this.szene, x, y + loecher.taste.unterMitte, 'salat').setDepth(E.salat);
    this.szene.tweens.add({ targets: salat, y: y + 8, duration: S.flugMs, onComplete: () => salat.destroy() });
  }

  /** Ein Salatblatt segelt neben das leere Loch und bleibt kurz liegen. */
  lassFallen(t: Taste): void {
    const [x, y] = loecher.orte[t];
    const salat = neuesBild(this.szene, x + 20, y - 24, 'salat').setDepth(E.salat);
    this.szene.tweens.add({ targets: salat, x: x + 27, y: y + 16, angle: 90, duration: 280, ease: 'Quad.easeIn' });
    this.szene.tweens.add({ targets: salat, alpha: 0, delay: S.liegtMs, duration: 300, onComplete: () => salat.destroy() });
  }

  /** Der Roboter zieht das Blatt in Kreisen ein. */
  saugeEin(t: Taste): void {
    const [x, y] = loecher.orte[t];
    const salat = neuesBild(this.szene, x + 22, y - 14, 'salat').setDepth(E.salat);
    this.szene.tweens.add({ targets: salat, x, y: y + 5, angle: 540, scale: 0.3, duration: 480, ease: 'Quad.easeIn', onComplete: () => salat.destroy() });
    for (let i = 0; i < 4; i++) this.steige(x + Phaser.Math.Between(-16, 16), y - 14, 'staub', 480 + i * 110);
  }

  herzen(t: Taste, anzahl = 1): void {
    const [x, y] = loecher.orte[t];
    for (let i = 0; i < anzahl; i++) this.steige(x + (i % 2 ? 1 : -1) * (23 - (i > 1 ? 5 : 0)), y - 4 - (i > 1 ? 8 : 0), 'herz', i * 90);
  }

  /** Zahl oder Wort steigt über dem Loch auf. */
  schreibe(t: Taste, text: string, farbe: number = FARBE.hell): void {
    const [x, y] = loecher.orte[t];
    const halb = Math.ceil(textbreite(text) / 2) + 3;
    const mitte = Phaser.Math.Clamp(x, halb, this.szene.scale.width - halb);
    const zahl = schreibeGross(this.szene, mitte, y - 22, text, 1, farbe).setDepth(E.zahlen + 1);
    this.szene.tweens.add({ targets: zahl, y: y - 32, duration: ansicht.zahlMs, ease: 'Quad.easeOut', onComplete: () => zahl.destroy() });
  }

  private steige(x: number, y: number, name: string, warte: number): void {
    const bild = neuesBild(this.szene, x, y, name).setDepth(E.zahlen).setVisible(false);
    this.szene.tweens.add({
      targets: bild,
      y: y - 16,
      delay: warte,
      duration: 600,
      onStart: () => bild.setVisible(true),
      onComplete: () => bild.destroy(),
    });
  }
}
