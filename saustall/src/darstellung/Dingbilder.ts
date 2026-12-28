import type * as Phaser from 'phaser';
import { ANSICHT, EBENE } from '../ansicht';
import { dingbild } from '../grafik';
import type { Ding } from '../welt/Ding';
import { WERTE } from '../welt/werte';

/** Alles, was fällt, fliegt oder herumliegt. */
export class Dingbilder {
  private readonly bilder = new Map<number, Phaser.GameObjects.Image>();

  constructor(private readonly szene: Phaser.Scene) {}

  zeichne(dinge: Ding[]): void {
    const da = new Set(dinge.map((d) => d.nr));
    for (const [nr, bild] of this.bilder) {
      if (da.has(nr)) continue;
      bild.destroy();
      this.bilder.delete(nr);
    }
    for (const d of dinge) {
      const bild = this.bilder.get(d.nr) ?? this.szene.add.image(0, 0, 'saustall-dinge', dingbild(d.was)).setOrigin(0.5, 1);
      this.bilder.set(d.nr, bild);
      const { weite, takt } = ANSICHT.wackeln;
      const wackelt = d.lage === 'wackelt';
      // Vor dem Fallen wird das Wackeln stärker. Liegendes liegt nicht auf einer Linie.
      const dx = wackelt ? Math.sin(d.zeit * takt) * weite * (d.zeit / WERTE.fall.wackelt) : 0;
      const dy = d.lage === 'liegt' ? (d.nr % 4) + 1 : 0;
      bild.setPosition(Math.round(d.x + dx), Math.round(d.y) + dy).setDepth(d.lage === 'liegt' ? EBENE.liegend + dy * 0.1 : EBENE.fallend);
      bild.setAngle(d.lage === 'fliegt' && d.vy < 1.5 ? Math.round(Math.sin(d.zeit * 0.2) * 2) * 10 : 0);
    }
  }
}
