import type * as Phaser from 'phaser';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { ANSICHT, EBENE, OBEN } from '../ansicht';
import { blasenbild, fundbild, inhaltsbild } from '../grafik';
import type { Blase } from '../welt/blasen/Blase';
import type { Futter } from '../welt/Futter';
import type { Gegnerart } from '../welt/typen';
import type { Welt } from '../welt/Welt';
import { Figurbild } from './Figurbild';
import { neuerGegner, zeichneFliegenden, zeichneFreien, zeichneGefangenen, zeichneGetragenen } from './Gegnerbild';
import { Wirkungsbild } from './Wirkungsbild';

type Bild = Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;

/** Hält zu jedem Ding der Welt ein Bild bereit und räumt weg, was verschwunden ist. */
export class Weltbild {
  readonly figuren: Figurbild[];
  private readonly bilder = new Map<object, Bild>();
  /** Bilder, die eine Blase noch eingedellt ist */
  private readonly dellen = new Map<number, number>();
  /** Eigener Schlüssel für das Bild in der Blase, die Blase selbst hat schon eines. */
  private readonly inhalte = new WeakMap<Blase, object>();
  private readonly gesehen = new Set<object>();
  private readonly wirkungen: Wirkungsbild;
  private zeit = 0;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly welt: Welt,
  ) {
    this.wirkungen = new Wirkungsbild(szene, welt);
    this.figuren = welt.figuren.map((f) => new Figurbild(szene, f));
  }

  delle(blase: number): void {
    this.dellen.set(blase, 1);
  }

  zeichne(): void {
    const { welt } = this;
    this.zeit++;
    this.gesehen.clear();
    for (const f of this.figuren) f.zeichne(this.zeit, welt.ablauf.phase !== 'spielt' && welt.ablauf.phase !== 'gescheitert');
    for (const g of welt.gegner) if (!g.gefangen) zeichneFreien(this.gegner(g, g.art), g, this.zeit);
    for (const b of welt.bad.blasen) this.zeichneBlase(b);
    for (const f of welt.beute.fliegende) zeichneFliegenden(this.gegner(f, f.art), f);
    for (const f of welt.beute.futter) this.zeichneFutter(f);
    this.zeichneRoboter();
    this.wirkungen.zeichne();
    for (const w of welt.wirkungen.laufende) for (const [i, { g, ort }] of w.beute.entries()) zeichneGetragenen(this.gegner(g, g.art), ort, this.zeit, i);
    for (const [ding, bild] of this.bilder) {
      if (this.gesehen.has(ding)) continue;
      bild.destroy();
      this.bilder.delete(ding);
    }
  }

  private bild<T extends Bild>(ding: object, baue: () => T): T {
    this.gesehen.add(ding);
    const da = this.bilder.get(ding);
    if (da) return da as T;
    const neu = baue();
    this.bilder.set(ding, neu);
    return neu;
  }

  private gegner(ding: object, art: Gegnerart): Phaser.GameObjects.Sprite {
    return this.bild(ding, () => neuerGegner(this.szene, art));
  }

  private zeichneBlase(b: Blase): void {
    const bild = this.bild(b, () => this.szene.add.sprite(0, 0, 'hatschi-blase-klein').setDepth(EBENE.blasen));
    const { wachsen, schillerTakt, wackelnBeimHupfen } = ANSICHT.blase;
    const unruhe = b.unruhe;
    const warnt = unruhe > 0 && Math.floor(this.zeit / (unruhe > 0.6 ? 3 : 7)) % 2 === 0;
    const schiller = Math.floor((this.zeit + b.nr * 7) / (warnt ? 3 : schillerTakt)) % 4;
    bild.setTexture(`hatschi-blase-${blasenbild(b.r)}`, schiller + (warnt ? 4 : 0));
    const delle = this.dellen.get(b.nr) ?? 0;
    if (delle > 0.05) this.dellen.set(b.nr, delle * 0.86);
    else this.dellen.delete(b.nr);
    // Im Flug lang gezogen, beim Hüpfen platt, sonst rund
    const zug = b.fliegt ? Math.min(0.3, Math.abs(b.vx) * 0.06) : 0;
    const wuchs = Math.min(1, 0.45 + (0.55 * b.alter) / wachsen);
    const platt = Math.cos((1 - delle) * 9) * delle * wackelnBeimHupfen;
    bild.setScale(wuchs * (1 + zug + platt), wuchs * (1 - zug * 0.7 - platt));
    const zittern = unruhe > 0.5 ? (this.zeit % 4 < 2 ? 1 : 0) : 0;
    bild.setPosition(Math.round(b.x) + zittern, Math.round(b.y) + OBEN);
    if (b.istBesuch) this.zeichneInhalt(b);
    b.inhalt.forEach((g, i) => zeichneGefangenen(this.gegner(g, g.art), b, i, this.zeit));
  }

  /** Wasser, Föhn, Herz oder Buchstabe in der Blase */
  private zeichneInhalt(b: Blase): void {
    const schluessel = this.inhalte.get(b) ?? {};
    this.inhalte.set(b, schluessel);
    const bild = this.bild(schluessel, () => this.szene.add.sprite(0, 0, 'hatschi-inhalt', inhaltsbild(b.zeichen ?? b.sorte)).setDepth(EBENE.blasen - 1));
    bild.setPosition(Math.round(b.x), Math.round(b.y) + OBEN).setAngle(Math.round(Math.sin(this.zeit * 0.08 + b.nr) * 2) * 4);
  }

  private zeichneFutter(f: Futter): void {
    const fund = fundbild(f.bild);
    const bild = this.bild(f, () => (fund < 0 ? neuesBild(this.szene, 0, 0, f.bild) : this.szene.add.sprite(0, 0, 'hatschi-fundstuecke', fund)).setOrigin(0.5, 1).setDepth(EBENE.futter));
    bild.setPosition(Math.round(f.x), Math.round(f.y) + OBEN);
    bild.setVisible(f.rest > 150 || Math.floor(this.zeit / 5) % 2 === 0);
    // Frisch gelandet federt es kurz nach.
    const jung = f.bleibt ? 0 : Math.max(0, 1 - f.alter / 16);
    bild.setScale(1 + jung * 0.35 * Math.cos(f.alter * 0.5), 1 - jung * 0.35 * Math.cos(f.alter * 0.5));
  }

  private zeichneRoboter(): void {
    const r = this.welt.ablauf.roboter;
    if (!r) return;
    const bild = this.bild(r, () => this.szene.add.sprite(0, 0, 'hatschi-roboter').setDepth(EBENE.roboter)) as Phaser.GameObjects.Sprite;
    bild.setFrame(Math.floor(this.zeit / 3) % 2);
    bild.setPosition(Math.round(r.x), Math.round(r.y + Math.sin(this.zeit * 0.1) * 1.5) + OBEN).setAngle(r.blick * 4);
  }
}
