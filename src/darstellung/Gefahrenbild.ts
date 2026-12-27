import * as Phaser from 'phaser';
import { KACHEL, mitteX, unten } from '../welt/geometrie';
import type { Welt } from '../welt/Welt';
import { EBENE } from './ebenen';
import type { Stempel } from './Stempel';

const FUSSABSTAND = 118;
const FUSS = { b: 60, h: 130 };
/** Bildzeilen des Fußes, die nur Hosenbein sind. */
const HOSE = 44;
const TRITT_S = 0.12;
const STURZ_S = 0.8;
const HINAUF_S = 0.45;

/** Saugroboter, Riesenfüße und Raubvogel samt ihren Vorwarnungen. */
export class Gefahrenbild {
  /** Seitlicher und senkrechter Versatz der Kamera, wenn der Boden bebt. */
  beben = { x: 0, y: 0 };
  private uhr = 0;
  private readonly schatten: Phaser.GameObjects.Graphics;
  private tritte: { x: number; y: number }[] = [];
  private zielX = 0;
  private zielY = 0;
  private phase = 'ruhe';

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly welt: Welt,
    private readonly stempel: Stempel,
  ) {
    this.schatten = szene.add.graphics().setDepth(EBENE.schatten);
  }

  zeichne(dt: number): void {
    this.uhr += dt;
    this.roboter();
    this.schatten.clear();
    this.beben = { x: 0, y: 0 };
    const g = this.welt.level.gefahr;
    if (!g) return;
    const { phase, fortschritt } = this.welt.gefahren;
    if (phase !== this.phase) {
      this.phase = phase;
      if (phase === 'warnung') this.merkeOrte(g.von * KACHEL, g.bis * KACHEL);
    }
    if (g.art === 'fuesse') this.fuesse(phase, fortschritt, fortschritt * g[phase]);
    else this.vogel(phase, fortschritt, fortschritt * g[phase], g.von * KACHEL, g.bis * KACHEL);
  }

  private roboter(): void {
    this.welt.roboter.forEach((r, i) => {
      const faehrt = Math.floor(this.uhr * (r.saugt > 0 ? 14 : 7)) % 2;
      const zittert = r.saugt > 0 && faehrt ? 1 : 0;
      const name = r.an ? `roboter_${faehrt}` : 'roboter_aus';
      this.stempel.setze(`roboter-${i}`, name, mitteX(r) + zittert, unten(r), { ebene: EBENE.dinge + 1, spiegeln: r.richtung < 0 });
    });
  }

  /** Ein Fuß landet nahe der gespielten Figur, die übrigen in gleichmäßigen Abständen daneben. */
  private merkeOrte(von: number, bis: number): void {
    const f = this.welt.figur;
    this.zielX = Math.max(von + 30, Math.min(bis - 30, mitteX(f)));
    this.zielY = unten(f);
    this.tritte = [];
    const erster = von + ((this.zielX - von) % FUSSABSTAND);
    for (let x = erster; x < bis; x += FUSSABSTAND) if (x > von + 10) this.tritte.push({ x, y: this.grund(x) });
  }

  /** Oberste Fläche, auf der ein Fuß von oben landet. Decken am oberen Rand zählen nicht. */
  private grund(x: number): number {
    const { karte } = this.welt;
    const breite = FUSS.b - 16;
    let imFreien = false;
    for (let y = 0; y < karte.hoehe; y++) {
      const r = { x: x - breite / 2, y: y * KACHEL + 1, b: breite, h: 2 };
      const belegt = karte.feste(r).length > 0 || karte.bretter(r).length > 0;
      if (!belegt) imFreien = true;
      else if (imFreien) return y * KACHEL;
    }
    return karte.hoehe * KACHEL;
  }

  private fuesse(phase: string, teil: number, sekunden: number): void {
    if (phase === 'warnung') {
      const stark = teil > 0.6 ? 2 : 1;
      if (Math.sin(this.uhr * 26) > 0.2) this.beben = { x: 0, y: Math.sin(this.uhr * 60) > 0 ? stark : 0 };
      for (const t of this.tritte) this.fleck(t.x, t.y, 6 + teil * 26, 0.12 + teil * 0.3);
      return;
    }
    if (phase === 'ruhe') {
      // Nach dem Tritt hebt sich der Fuß wieder aus dem Bild.
      if (this.tritte.length && sekunden < HINAUF_S) this.setzeFuesse((sekunden / HINAUF_S) * (FUSS.h + 70));
      return;
    }
    if (sekunden < 0.25) this.beben = { x: Math.sin(this.uhr * 70) > 0 ? 2 : -2, y: Math.sin(this.uhr * 50) > 0 ? 3 : 0 };
    this.setzeFuesse((1 - Math.min(1, sekunden / TRITT_S)) * FUSS.h);
  }

  private setzeFuesse(hoehe: number): void {
    this.tritte.forEach((t, i) => {
      this.fleck(t.x, t.y, 32 - Math.min(20, hoehe / 8), 0.4);
      const spiegeln = i % 2 === 1;
      this.stempel.setze(`fuss-${i}`, 'fuss', t.x, t.y - hoehe, { ebene: EBENE.gefahr, spiegeln });
      // Das Hosenbein reicht bis über den Bildrand hinaus.
      this.stempel.setze(`hose-${i}`, 'fuss', t.x, t.y - hoehe - HOSE, { ebene: EBENE.gefahr, spiegeln, nurOben: HOSE });
    });
  }

  private vogel(phase: string, teil: number, sekunden: number, von: number, bis: number): void {
    const kamera = this.szene.cameras.main;
    const links = Math.max(von, kamera.scrollX) - 60;
    const rechts = Math.min(bis, kamera.scrollX + kamera.width) + 60;
    if (rechts - links < 120) return;
    if (phase === 'warnung') {
      // Der Schatten zieht zweimal vorbei, beim zweiten Mal dunkler und dichter.
      const runde = teil < 0.5 ? teil * 2 : (teil - 0.5) * 2;
      const x = teil < 0.5 ? links + (rechts - links) * runde : rechts - (rechts - links) * runde;
      this.stempel.setze('vogelschatten', 'vogel_schatten', x, this.grund(x) + 9, {
        ebene: EBENE.schatten, alpha: teil < 0.5 ? 0.45 : 0.75, spiegeln: teil >= 0.5,
      });
      return;
    }
    if (phase !== 'aktiv') return;
    const q = Math.min(1, sekunden / STURZ_S);
    if (q >= 1) return;
    const x = this.zielX - 190 + 380 * q;
    const tiefe = Math.sin(q * Math.PI);
    const y = kamera.scrollY - 30 + (this.zielY - 6 - (kamera.scrollY - 30)) * tiefe;
    this.stempel.setze('vogelschatten', 'vogel_schatten', x, this.zielY + 9, { ebene: EBENE.schatten, alpha: 0.3 + tiefe * 0.5 });
    this.stempel.setze('vogel', 'vogel', x, y, { ebene: EBENE.gefahr });
  }

  private fleck(x: number, y: number, breite: number, staerke: number): void {
    const b = Math.round(breite);
    this.schatten.fillStyle(0x2e2832, staerke);
    this.schatten.fillRect(Math.round(x) - b, y - 1, b * 2, 3).fillRect(Math.round(x) - b + 4, y - 2, b * 2 - 8, 5);
  }
}
