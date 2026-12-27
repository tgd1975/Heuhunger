import type * as Phaser from 'phaser';
import menuetasten from '../../daten/menuetasten.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import type { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { klick } from '../../../gemeinsam/ton';

export interface Punkt {
  x: number;
  y: number;
  b: number;
  h: number;
  tue: () => void;
}

export interface Wahl {
  /** Bei Esc */
  raus?: () => void;
  /** Welches Feld am Anfang ausgesucht ist */
  start?: number;
  /** Bei Pfeil links und rechts. Ohne das wandert auch damit die Auswahl. */
  blaettere?: (schritt: 1 | -1) => void;
  /** Gleich nach einer Runde: Wer noch auf die Leertaste hämmert, wählt nichts aus */
  ohneLeertaste?: boolean;
}

/** Auswählbare Felder auf einer Tafel, für Pfeile und Enter, Maus und Finger. */
export class Auswahl {
  /** Nummer des ausgesuchten Felds */
  private nr: number;
  /** Der Tastendruck, der diese Tafel geöffnet hat, soll nicht auch gleich etwas auswählen. */
  private readonly seit = performance.now();
  private readonly balken: Phaser.GameObjects.Graphics;

  constructor(
    tafel: Holztafel,
    private readonly punkte: Punkt[],
    private readonly wahl: Wahl = {},
  ) {
    this.nr = Math.min(wahl.start ?? 0, punkte.length - 1);
    const szene = tafel.scene;
    this.balken = szene.add.graphics();
    tafel.addAt(this.balken, 1);
    punkte.forEach((p, i) => {
      const flaeche = szene.add.zone(p.x, p.y, p.b, p.h).setOrigin(0).setInteractive({ cursor: 'pointer' });
      flaeche.on('pointerover', () => this.waehle(i));
      flaeche.on('pointerup', () => {
        this.waehle(i);
        this.tue(p.tue);
      });
      tafel.add(flaeche);
    });
    this.zeichne();
    szene.input.keyboard?.on('keydown', this.taste, this);
    tafel.once('destroy', () => szene.input.keyboard?.off('keydown', this.taste, this));
  }

  private taste(e: KeyboardEvent): void {
    if (e.repeat || e.timeStamp <= this.seit) return;
    if (e.code === 'Space' && this.wahl.ohneLeertaste) return;
    const { blaettere, raus } = this.wahl;
    if (blaettere && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) return this.tue(() => blaettere(e.code === 'ArrowLeft' ? -1 : 1));
    const n = this.punkte.length;
    switch ((menuetasten as Record<string, string>)[e.code]) {
      case 'zurueck':
        return this.waehle((this.nr + n - 1) % n);
      case 'vor':
        return this.waehle((this.nr + 1) % n);
      case 'ok':
        return this.tue(this.punkte[this.nr].tue);
      case 'raus':
        if (raus) this.tue(raus);
    }
  }

  private tue(was: () => void): void {
    klick();
    was();
  }

  get gewaehlt(): number {
    return this.nr;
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
