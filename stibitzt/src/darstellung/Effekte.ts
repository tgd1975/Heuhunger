import * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { textbreite } from '../../../gemeinsam/schrift/schrift';
import { schreibeGross } from '../oberflaeche/grossschrift';
import type { Ort } from '../regeln/typen';

const { zahlen } = ansicht.ebenen;

/** Kurzlebiges: Zahlen, Herzen und Klirrstriche. */
export class Effekte {
  private wort?: Phaser.GameObjects.Container;
  /** Was länger stehen bleibt als eine Zahl */
  private readonly lange = new Set<Phaser.GameObjects.Container>();

  constructor(private readonly szene: Phaser.Scene) {}

  /** Zahl oder Wort steigt über dem Ort auf. */
  schreibe({ x, y }: Ort, text: string, farbe: number = FARBE.hell, dauer = ansicht.zahlMs): Phaser.GameObjects.Container {
    const halb = Math.ceil(textbreite(text) / 2) + 3;
    const mitte = Phaser.Math.Clamp(x, halb, this.szene.scale.width - halb);
    const oben = Math.max(30, y - 18);
    const zahl = schreibeGross(this.szene, mitte, oben, text, 1, farbe).setDepth(zahlen + 1);
    this.szene.tweens.add({ targets: zahl, y: oben - 9, duration: dauer, ease: 'Quad.easeOut', onComplete: () => zahl.destroy() });
    if (dauer > ansicht.zahlMs) {
      this.lange.add(zahl);
      zahl.once('destroy', () => this.lange.delete(zahl));
    }
    return zahl;
  }

  /** Ein Wort zur Bedienung. Das vorige geht dabei weg, sonst stehen zwei verschmiert übereinander. */
  hinweise(ort: Ort, text: string, farbe: number, dauer: number): void {
    this.verstanden();
    this.wort = this.schreibe(ort, text, farbe, dauer);
  }

  /** Es hat geklappt, also braucht das Wort zur Bedienung niemand mehr. */
  verstanden(): void {
    if (!this.wort?.active) return;
    this.szene.tweens.killTweensOf(this.wort);
    this.wort.destroy();
  }

  /** Beim Wechsel: Wörter zur alten Spielart gehen weg. Punkte und Herzen steigen noch fertig auf. */
  wechsle(): void {
    for (const wort of this.lange) {
      this.szene.tweens.killTweensOf(wort);
      wort.destroy();
    }
  }

  herzen({ x, y }: Ort, anzahl: number): void {
    for (let i = 0; i < anzahl; i++) {
      const bild = neuesBild(this.szene, x + (i % 2 ? 1 : -1) * (8 + i * 3), y - 6, 'herz').setDepth(zahlen);
      this.szene.tweens.add({ targets: bild, y: y - 24, delay: i * 90, duration: 600, onComplete: () => bild.destroy() });
    }
  }

  /** Striche rundherum, wie bei einem angestoßenen Glas. */
  klirre({ x, y }: Ort): void {
    const g = this.szene.add.graphics().setDepth(zahlen);
    this.szene.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 260,
      onUpdate: (tween) => {
        const weit = 9 + (tween.getValue() ?? 1) * 6;
        g.clear().fillStyle(FARBE.hell);
        for (let i = 0; i < 8; i++) {
          const w = (i * Math.PI) / 4;
          for (let l = 0; l < 3; l++) g.fillRect(Math.round(x + Math.cos(w) * (weit + l)), Math.round(y + Math.sin(w) * (weit + l)), 1, 1);
        }
      },
      onComplete: () => g.destroy(),
    });
  }
}
