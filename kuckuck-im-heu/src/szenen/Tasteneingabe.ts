import type * as Phaser from 'phaser';
import { LEERTASTE, type Satz } from '../regeln/Satz';
import type { Taste } from '../regeln/typen';
import { mitZusatztaste } from '../tasten';

const FELD = { b: 54, h: 54, hoeher: 17 };
const FELD_LEERTASTE = { b: 104, h: 34, hoeher: 14 };

/** Meldet Drücken und Loslassen, egal ob Taste, Maus oder mehrere Finger zugleich. */
export class Tasteneingabe {
  readonly gedrueckt = new Set<Taste>();
  private readonly zeiger = new Map<number, Taste>();

  constructor(
    szene: Phaser.Scene,
    satz: Satz,
    private readonly druecke: (t: Taste) => void,
    private readonly lasse: (t: Taste) => void,
  ) {
    szene.input.addPointer(2);
    szene.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      const t = satz.zuCode(e.code);
      if (t && !e.repeat && !mitZusatztaste(e)) this.runter(t);
    });
    szene.input.keyboard?.on('keyup', (e: KeyboardEvent) => {
      const t = satz.zuCode(e.code);
      if (t) this.hoch(t);
    });
    for (const t of satz.tasten) {
      const [x, y] = satz.angaben[t].ort;
      const { b, h, hoeher } = t === LEERTASTE ? FELD_LEERTASTE : FELD;
      const feld = szene.add.zone(x - b / 2, y - hoeher, b, h).setOrigin(0).setInteractive({ cursor: 'pointer' });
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
