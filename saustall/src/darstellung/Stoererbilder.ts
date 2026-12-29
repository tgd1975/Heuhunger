import type * as Phaser from 'phaser';
import { ANSICHT, EBENE } from '../ansicht';
import { moebelhoch } from '../grafik';
import { Polster } from '../welt/stoerer/Polster';
import { Sauger } from '../welt/stoerer/Sauger';
import { Sperre } from '../welt/stoerer/Sperre';
import type { Stoerer } from '../welt/stoerer/Stoerer';
import type { Welt } from '../welt/Welt';
import { WERTE } from '../welt/werte';

const A = ANSICHT.stoerer;
const { zimmer } = WERTE;
const RAND = 0x4a2e1c;
const GELB = 0xffd860;
const HELL = 0xfffadc;

/** Saugroboter und Pölster samt ihrer Vorwarnung: ein Zeichen am Rand, ein Schatten am Boden. Das Kind am Möbel zeichnet das Zimmer. */
export class Stoererbilder {
  private readonly bilder = new Map<number, Phaser.GameObjects.Image>();
  private readonly warnungen: Phaser.GameObjects.Graphics;
  private readonly schatten: Phaser.GameObjects.Graphics;
  private uhr = 0;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly welt: Welt,
  ) {
    this.schatten = szene.add.graphics().setDepth(EBENE.liegend - 1);
    this.warnungen = szene.add.graphics().setDepth(EBENE.effekte);
  }

  zeichne(): void {
    this.uhr++;
    this.warnungen.clear();
    this.schatten.clear();
    const alle = this.welt.seiten.flatMap((s) => s.stoerer);
    const da = new Set(alle.map((s) => s.nr));
    for (const [nr, bild] of this.bilder) {
      if (da.has(nr)) continue;
      bild.destroy();
      this.bilder.delete(nr);
    }
    for (const s of alle) {
      if (s instanceof Sauger) this.sauger(s);
      else if (s instanceof Polster) this.polster(s);
      else if (s instanceof Sperre && !s.unterwegs) this.achtung(s.x, ANSICHT.moebelBoden - moebelhoch(s.moebel) - ANSICHT.stoerer.zeichenMoebel);
    }
  }

  private bild(s: Stoerer, name: string): Phaser.GameObjects.Image {
    const bild = this.bilder.get(s.nr) ?? this.szene.add.image(0, 0, name, 0).setOrigin(0.5, 1);
    this.bilder.set(s.nr, bild);
    return bild;
  }

  private sauger(s: Sauger): void {
    // Solange er wartet, schaut er ein Stück bei der Wand herein.
    const x = s.richtung > 0 ? Math.max(s.x, A.lugt) : Math.min(s.x, zimmer.breite - A.lugt);
    const zittert = s.unterwegs ? 0 : Math.floor(this.uhr / 4) % 2;
    // Am Klebeband verschwindet er.
    const bis = s.richtung > 0 ? zimmer.breite / 2 - s.x : s.x - zimmer.breite / 2;
    this.bild(s, 'saustall-sauger')
      .setFrame(Math.floor(this.uhr / (s.unterwegs ? 4 : 12)) % 2)
      .setFlipX(s.richtung < 0)
      .setAlpha(this.welt.art === 'gegeneinander' ? Math.max(0, Math.min(1, bis / A.verblasst)) : 1)
      .setDepth(EBENE.figuren - 1)
      .setPosition(Math.round(x) + zittert, zimmer.boden + 1);
    if (!s.unterwegs) this.achtung(x, zimmer.boden - A.zeichenHoch);
  }

  private polster(p: Polster): void {
    const wartet = !p.unterwegs;
    const dx = wartet ? Math.round(Math.sin(p.zeit * ANSICHT.wackeln.takt) * ANSICHT.wackeln.weite) : 0;
    this.bild(p, 'saustall-polster')
      .setDepth(EBENE.fallend + 0.5)
      .setPosition(Math.round(p.x) + dx, Math.round(p.y) + 1);
    // Wo er herunterkommt: ein Schatten, der wächst und dunkler wird.
    const nah = Math.max(0, (p.y - zimmer.kante) / (zimmer.boden - zimmer.kante));
    const breit = Math.round(WERTE.polster.halb * (1 + nah));
    this.schatten.fillStyle(0x1c1424, 0.25 + nah * 0.3).fillEllipse(Math.round(p.x), zimmer.boden + 2, breit * 2, 6);
    if (wartet) this.achtung(p.x, p.y - A.zeichenPolster);
  }

  /** Ein gelbes Dreieck mit Rufzeichen, das hüpft. `unten` ist seine Unterkante. */
  private achtung(x: number, ruhe: number): void {
    const unten = Math.round(ruhe - Math.abs(Math.sin(this.uhr * 0.16)) * 3);
    const mitte = Math.max(8, Math.min(zimmer.breite - 8, Math.round(x)));
    const g = this.warnungen;
    for (let i = 0; i < 13; i++) g.fillStyle(RAND).fillRect(mitte - Math.ceil(i / 2) - 1, unten - 12 + i, Math.ceil(i / 2) * 2 + 3, 1);
    for (let i = 2; i < 12; i++) g.fillStyle(this.uhr % 24 < 16 ? GELB : HELL).fillRect(mitte - Math.ceil(i / 2) + 1, unten - 12 + i, Math.ceil(i / 2) * 2 - 1, 1);
    g.fillStyle(RAND).fillRect(mitte, unten - 8, 1, 4).fillRect(mitte, unten - 3, 1, 2);
  }
}
