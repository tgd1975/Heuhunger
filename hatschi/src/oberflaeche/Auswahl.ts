import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import type { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { klick } from '../../../gemeinsam/ton';
import type { Steuerung } from '../eingabe/Steuerung';

export interface Punkt {
  x: number;
  y: number;
  b: number;
  h: number;
  tue: () => void;
}

/** Auswählbare Felder auf einer Tafel: Tastatur und Gamepad über `lies`, Maus und Finger direkt. */
export class Auswahl {
  private readonly balken: Phaser.GameObjects.Graphics;

  constructor(
    tafel: Holztafel,
    private readonly punkte: Punkt[],
    private readonly raus?: () => void,
    private nr = 0,
  ) {
    const { scene } = tafel;
    this.balken = scene.add.graphics();
    tafel.addAt(this.balken, 1);
    punkte.forEach((p, i) => {
      const flaeche = scene.add.zone(p.x, p.y, p.b, p.h).setOrigin(0).setInteractive({ cursor: 'pointer' });
      flaeche.on('pointerover', () => this.waehle(i));
      flaeche.on('pointerup', () => {
        this.waehle(i);
        this.tue(p.tue);
      });
      tafel.add(flaeche);
    });
    this.zeichne();
  }

  get gewaehlt(): number {
    return this.nr;
  }

  lies(s: Steuerung): void {
    const n = this.punkte.length;
    if (s.nimm('hoch')) this.waehle((this.nr + n - 1) % n);
    if (s.nimm('runter')) this.waehle((this.nr + 1) % n);
    const [ok, zurueck, pause] = [s.nimm('ok'), s.nimm('zurueck'), s.nimm('pause')];
    s.nimmIrgendeine();
    if (ok) this.tue(this.punkte[this.nr].tue);
    else if ((zurueck || pause) && this.raus) this.tue(this.raus);
  }

  private tue(was: () => void): void {
    klick();
    was();
  }

  private waehle(nr: number): void {
    if (nr === this.nr) return;
    this.nr = nr;
    klick();
    this.zeichne();
  }

  private zeichne(): void {
    const { x, y, b, h } = this.punkte[this.nr];
    this.balken.clear().fillStyle(FARBE.holzDunkel).fillRect(x, y, b, h);
    this.balken.fillStyle(FARBE.auswahl).fillRect(x + 1, y + 1, b - 2, h - 2);
  }
}
