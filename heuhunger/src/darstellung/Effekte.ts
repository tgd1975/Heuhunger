import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import type { Ereignis } from '../welt/Dinge';
import { unten } from '../welt/geometrie';
import type { Welt } from '../welt/Welt';
import { EBENE } from './ebenen';
import type { Stempel } from './Stempel';

interface Teilchen {
  bild?: string;
  farbe?: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  schwer: number;
  alter: number;
  dauer: number;
  breite: number;
  /** Seitliches Schaukeln wie bei Noten. */
  wiegt?: number;
}

const zufall = Phaser.Math.FloatBetween;
const HOECHSTENS = 140;

/** Kurzlebige Kleinigkeiten: Halme, Staub, Sterne, Noten, Tropfen, Rufzeichen. */
export class Effekte {
  private liste: Teilchen[] = [];
  private readonly stift: Phaser.GameObjects.Graphics;
  private uhr = 0;

  constructor(
    szene: Phaser.Scene,
    private readonly welt: Welt,
    private readonly stempel: Stempel,
  ) {
    this.stift = szene.add.graphics().setDepth(EBENE.halme);
  }

  zeichne(dt: number): void {
    this.uhr += dt;
    this.stift.clear();
    this.liste = this.liste.filter((t) => (t.alter += dt) < t.dauer);
    this.liste.forEach((t, i) => {
      t.vy += t.schwer * dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      const x = t.x + (t.wiegt ? Math.sin(t.alter * 7) * t.wiegt : 0);
      const alpha = Math.min(1, (t.dauer - t.alter) * 5);
      if (t.bild) this.stempel.setze(`teil-${i}`, t.bild, x, t.y, { ebene: EBENE.zeichen, alpha });
      else this.stift.fillStyle(t.farbe ?? FARBE.hell, alpha).fillRect(Math.round(x), Math.round(t.y), t.breite, 1);
    });
    this.stets();
  }

  /** Was dauernd passiert, solange ein Zustand anhält. */
  private stets(): void {
    for (const f of this.welt.figuren) {
      if (f.popcorn > 0 && Math.random() < 0.08) this.sterne(f.x + f.b / 2, f.y, 1);
      if (f.schiebt && Math.random() < 0.15) this.staub(f.x + f.b / 2 + f.blick * 12, unten(f), 1);
      if (f.kauZeit > 0 && Math.random() < 0.25) this.halme(f.x + f.b / 2 + f.blick * 14, f.y + 6, 1);
    }
    for (const r of this.welt.roboter) if (r.saugt > 0 && Math.random() < 0.3) this.staub(r.x + r.b / 2 + r.richtung * 14, unten(r), 1);
  }

  bei(e: Ereignis): void {
    const { x, y } = e;
    switch (e.art) {
      case 'biss':
      case 'weggefressen':
      case 'ernte':
      case 'salat':
        return this.halme(x, y + 4, 6);
      case 'altes_heu':
      case 'plumps':
      case 'bricht':
      case 'gatter':
      case 'steg':
        return this.staub(x, y + 6, e.art === 'bricht' ? 6 : 3);
      case 'landet':
        return this.staub(x, y + 14, 1);
      case 'nachschub':
      case 'leckerli':
      case 'treffen':
      case 'fertig':
        if (e.art === 'treffen') this.herzen(x, y);
        return this.sterne(x, y, 8);
      case 'rastet':
        return this.sterne(x, y, 3);
      case 'platsch':
        return this.tropfen(x, y);
      case 'pfiff':
        return this.noten(x, y, e.wer === 'brownie' ? 3 : 2);
      case 'mutlos':
      case 'blick_noetig':
      case 'braucht_deckung':
      case 'erwischt':
      case 'fenchelnase':
      case 'schreck':
        return this.rufzeichen(x, y);
      case 'nass':
        return this.tropfen(x, y + 8);
    }
  }

  halme(x: number, y: number, anzahl: number): void {
    for (let i = 0; i < anzahl; i++) {
      const farbe = FARBE.heu[Phaser.Math.Between(0, 4)];
      this.neu({ farbe, x: x + zufall(-5, 5), y, vx: zufall(-26, 26), vy: zufall(-50, -10), schwer: 130, dauer: zufall(0.5, 0.9), breite: Phaser.Math.Between(2, 4) });
    }
  }

  staub(x: number, y: number, anzahl: number): void {
    for (let i = 0; i < anzahl; i++) this.neu({ bild: 'staub', x: x + zufall(-8, 8), y, vx: zufall(-14, 14), vy: zufall(-14, -4), schwer: 0, dauer: zufall(0.3, 0.6), breite: 1 });
  }

  sterne(x: number, y: number, anzahl: number): void {
    for (let i = 0; i < anzahl; i++) this.neu({ bild: 'stern', x: x + zufall(-8, 8), y, vx: zufall(-45, 45), vy: zufall(-70, -20), schwer: 110, dauer: zufall(0.4, 0.8), breite: 1 });
  }

  private herzen(x: number, y: number): void {
    for (let i = 0; i < 5; i++) this.neu({ bild: 'herz', x: x + zufall(-14, 14), y, vx: 0, vy: zufall(-24, -12), schwer: 0, dauer: zufall(0.9, 1.6), breite: 1, wiegt: 3 });
  }

  private noten(x: number, y: number, anzahl: number): void {
    for (let i = 0; i < anzahl; i++) {
      this.neu({ bild: 'note', x: x + 10 + i * 9, y: y - 2 - i * 4, vx: 6, vy: -18, schwer: 0, dauer: 0.7 + i * 0.2, breite: 1, wiegt: 2 });
    }
  }

  private tropfen(x: number, y: number): void {
    for (let i = 0; i < 9; i++) this.neu({ farbe: 0xa8d8f0, x: x + zufall(-8, 8), y, vx: zufall(-40, 40), vy: zufall(-95, -40), schwer: 260, dauer: zufall(0.4, 0.7), breite: 2 });
  }

  private rufzeichen(x: number, y: number): void {
    this.neu({ bild: 'ausrufezeichen', x, y: y - 6, vx: 0, vy: -5, schwer: 0, dauer: 0.7, breite: 1 });
  }

  private neu(t: Omit<Teilchen, 'alter'>): void {
    if (this.liste.length < HOECHSTENS) this.liste.push({ ...t, alter: 0 });
  }
}
