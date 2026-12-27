import type * as Phaser from 'phaser';
import loecher from '../../daten/loecher.json';
import { TASTEN, type Taste } from '../regeln/typen';
import { tasteZu } from '../tasten';

const FELD = { b: 58, h: 56, hoeher: 18 };

/** Meldet Drücken und Loslassen, egal ob Taste, Maus oder mehrere Finger zugleich. */
export class Tasteneingabe {
  readonly gedrueckt = new Set<Taste>();
  private readonly zeiger = new Map<number, Taste>();

  constructor(
    szene: Phaser.Scene,
    private readonly druecke: (t: Taste) => void,
    private readonly lasse: (t: Taste) => void,
  ) {
    szene.input.addPointer(2);
    szene.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      const t = tasteZu(e);
      if (t && !e.repeat) this.runter(t);
    });
    szene.input.keyboard?.on('keyup', (e: KeyboardEvent) => {
      const t = TASTEN.find((x) => `Key${x}` === e.code);
      if (t) this.hoch(t);
    });
    for (const t of TASTEN) {
      const [x, y] = loecher.orte[t];
      const feld = szene.add.zone(x - FELD.b / 2, y - FELD.hoeher, FELD.b, FELD.h).setOrigin(0).setInteractive({ cursor: 'pointer' });
      feld.on('pointerdown', (p: Phaser.Input.Pointer) => {
        this.zeiger.set(p.id, t);
        this.runter(t);
      });
    }
    for (const art of ['pointerup', 'pointerupoutside']) {
      szene.input.on(art, (p: Phaser.Input.Pointer) => {
        const t = this.zeiger.get(p.id);
        this.zeiger.delete(p.id);
        if (t) this.hoch(t);
      });
    }
  }

  /** Beim Pausieren: Was man inzwischen loslässt, bekommt das Spiel nicht mehr mit. */
  lasseAlles(): void {
    for (const t of [...this.gedrueckt]) this.hoch(t);
    this.zeiger.clear();
  }

  private runter(t: Taste): void {
    this.gedrueckt.add(t);
    this.druecke(t);
  }

  private hoch(t: Taste): void {
    if (this.gedrueckt.delete(t)) this.lasse(t);
  }
}
