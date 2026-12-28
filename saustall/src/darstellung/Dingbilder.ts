import type * as Phaser from 'phaser';
import { ANSICHT, EBENE } from '../ansicht';
import { dingbild } from '../grafik';
import type { Ding } from '../welt/Ding';
import { DINGE, WERTE } from '../welt/werte';
import { Doppelrand } from './Doppelt';

/** Alles, was fällt, fliegt oder herumliegt. */
export class Dingbilder {
  private readonly bilder = new Map<number, Phaser.GameObjects.Image>();
  private readonly raender = new Map<number, Doppelrand>();
  private uhr = 0;

  constructor(private readonly szene: Phaser.Scene) {}

  zeichne(dinge: Ding[]): void {
    this.uhr++;
    const da = new Set(dinge.map((d) => d.nr));
    for (const [nr, rand] of this.raender) {
      if (da.has(nr)) continue;
      rand.destroy();
      this.raender.delete(nr);
    }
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
      const { schwebt, hoch } = ANSICHT.laeuft;
      // Ein Ballon pendelt beim Sinken ein bisschen.
      const treibt = d.lage === 'faellt' && DINGE[d.was].fall === 'schwebt' ? Math.sin(d.zeit * schwebt.takt) * schwebt.weite : 0;
      const dx = wackelt ? Math.sin(d.zeit * takt) * weite * (d.zeit / WERTE.fall.wackelt) : treibt;
      const dy = d.lage === 'liegt' ? (d.nr % 4) + 1 : 0;
      // Wer davonläuft, hupft dabei.
      const schritt = d.laeuft ? Math.sin(this.uhr * ANSICHT.laeuft.takt) : 0;
      bild.setPosition(Math.round(d.x + dx), Math.round(d.y - Math.abs(schritt) * hoch) + dy).setDepth(d.lage === 'liegt' ? EBENE.liegend + dy * 0.1 : EBENE.fallend);
      bild.setAngle(d.lage === 'fliegt' && d.vy < 1.5 ? Math.round(Math.sin(d.zeit * 0.2) * 2) * 10 : Math.round(schritt * 1.5) * 8);
      if (d.doppelt) {
        const rand = this.raender.get(d.nr) ?? new Doppelrand(this.szene);
        this.raender.set(d.nr, rand);
        rand.zeichne(d.was, bild.x, bild.y, bild.depth, this.uhr, bild.angle);
      }
    }
  }
}
