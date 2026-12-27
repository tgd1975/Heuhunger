import * as Phaser from 'phaser';
import buehne from '../../daten/buehne.json';
import tastatur from '../../daten/tastatur.json';
import { gelernt } from '../uebung/lektionen';
import { stufe, type Tastenwerte } from '../uebung/tastenwerte';
import { gross, klein } from '../uebung/zeichen';
import { GEHAEUSE, kappenZu, tastenfelder, type Tastenfeld } from './tastenlage';
import { Schriftbild } from './Schriftbild';
import { breite, maleZeichen } from './tippschrift';

export type Zustand = 'zu' | 'frei' | 'kennt' | 'gut' | 'hinweis' | 'falsch';

const TEXTUR = 'pfoten-tastatur';
const BLITZ = 260;
const beschriftung: Record<string, string> = tastatur.beschriftung;

/** Die gezeichnete Tastatur. Jede Taste hat einen Grundzustand und kann kurz aufleuchten. */
export class Tastatur extends Phaser.GameObjects.Container {
  private readonly kappen = new Map<string, Phaser.GameObjects.Image>();
  private readonly grund = new Map<string, Zustand>();
  private readonly blitze = new Map<string, Phaser.Time.TimerEvent>();
  private readonly schrift: Schriftbild;
  private hinweise: string[] = [];

  constructor(szene: Phaser.Scene, x = buehne.tastatur.x, y = buehne.tastatur.y) {
    super(szene, x, y);
    szene.add.existing(this);
    const textur = szene.textures.get(TEXTUR);
    const teil = (name: string, zustand: Zustand, f: { x: number; y: number; b: number; h: number }): string => {
      const rahmen = `${name}:${zustand}`;
      if (!textur.has(rahmen)) textur.add(rahmen, 0, f.x, f.y + tastatur.zustaende.indexOf(zustand) * GEHAEUSE.h, f.b, f.h);
      return rahmen;
    };
    this.add(szene.add.image(0, 0, TEXTUR, teil('ganz', 'zu', { x: 0, y: 0, ...GEHAEUSE })).setOrigin(0));
    for (const f of tastenfelder) {
      for (const z of tastatur.zustaende as Zustand[]) teil(f.name, z, f);
      const kappe = szene.add.image(f.x, f.y, TEXTUR, `${f.name}:zu`).setOrigin(0);
      this.kappen.set(f.name, kappe);
      this.grund.set(f.name, 'zu');
      this.add(kappe);
    }
    this.schrift = new Schriftbild(szene, 0, 0, GEHAEUSE.b, GEHAEUSE.h);
    this.add(this.schrift);
    this.add(szene.add.image(0, 0, 'pfoten-broesel').setOrigin(0));
    this.beschrifte();
  }

  /** Tasten bis zu dieser Lektion sind hell, der Rest bleibt grau. */
  zeigeGelernte(nr: number): this {
    for (const t of gelernt(nr)) this.setzeGrund(t, 'frei');
    return this.beschrifte();
  }

  /** Färbt jede bekannte Taste danach, wie gut sie schon gefunden wird. */
  zeigeStufen(nr: number, werte: Tastenwerte): this {
    for (const t of gelernt(nr)) this.setzeGrund(t, stufe(werte[t]));
    return this.beschrifte();
  }

  /** Lässt Tasten leuchten, bis etwas anderes gesetzt wird. */
  zeigeHinweis(tasten: string[]): void {
    const neu = tasten.flatMap(kappenZu);
    if (neu.join() === this.hinweise.join()) return;
    const alt = this.hinweise;
    this.hinweise = neu;
    for (const k of new Set([...alt, ...neu])) this.zeichne(k);
  }

  /** Kurzes Aufleuchten nach einem Anschlag. */
  leuchte(taste: string, zustand: Zustand): void {
    for (const kappe of kappenZu(klein(taste))) {
      const bild = this.kappen.get(kappe);
      if (!bild) continue;
      this.blitze.get(kappe)?.remove();
      bild.setFrame(`${kappe}:${zustand}`);
      this.blitze.set(kappe, this.scene.time.delayedCall(BLITZ, () => {
        this.blitze.delete(kappe);
        this.zeichne(kappe);
      }));
    }
  }

  private setzeGrund(taste: string, zustand: Zustand): void {
    for (const k of kappenZu(taste)) {
      this.grund.set(k, zustand);
      this.zeichne(k);
    }
  }

  private zeichne(kappe: string): void {
    if (this.blitze.has(kappe)) return;
    const zustand = this.hinweise.includes(kappe) ? 'hinweis' : this.grund.get(kappe) ?? 'zu';
    this.kappen.get(kappe)?.setFrame(`${kappe}:${zustand}`);
  }

  private beschrifte(): this {
    this.schrift.male((stift) => {
      for (const f of tastenfelder) {
        const text = [...f.name].length === 1 ? gross(f.name) : beschriftung[f.name];
        if (text) maleZeichen(stift, text, f.x + Math.floor((f.b - breite(text)) / 2), oben(f, text), this.farbe(f));
      }
    });
    return this;
  }

  private farbe(f: Tastenfeld): string {
    return this.grund.get(f.name) === 'zu' ? buehne.farben.aufZu : buehne.farben.tinte;
  }
}

/** Umlaute brauchen oben Platz für ihre Punkte, Satzzeichen rücken in die Mitte. */
function oben(f: Tastenfeld, text: string): number {
  if (/[ÄÖÜ]/.test(text)) return f.y + 1;
  return /[.,]/.test(text) ? f.y - 2 : f.y;
}
