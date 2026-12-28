import type * as Phaser from 'phaser';
import { ANSICHT, EBENE, OBEN } from '../ansicht';
import { Kluppe } from '../welt/gegner/Kluppe';
import { Grosser } from '../welt/gegner/Grosser';
import { Kleinlurch } from '../welt/gegner/Kleinlurch';
import { Oberlurch } from '../welt/gegner/Oberlurch';
import { Sockenkoenig } from '../welt/gegner/Sockenkoenig';
import type { Welt } from '../welt/Welt';
import { WERTE } from '../welt/werte';
import type { Luftstoss } from '../welt/wirkungen/Luftstoss';
import { Schwall } from '../welt/wirkungen/Schwall';

const { wasserfarben, windfarbe, kordel, warnfarbe, leben } = ANSICHT.wirkung;
const [TIEF, HELL, SCHAUM] = wasserfarben.map(Number);

/** Was sich nicht als fertiges Bild zeichnen lässt: Wasser, Wind, Kordeln und der Landeplatz des Königs. */
export class Wirkungsbild {
  private readonly hinten: Phaser.GameObjects.Graphics;
  private readonly vorne: Phaser.GameObjects.Graphics;
  private zeit = 0;

  constructor(
    szene: Phaser.Scene,
    private readonly welt: Welt,
  ) {
    this.hinten = szene.add.graphics().setDepth(EBENE.futter - 1);
    this.vorne = szene.add.graphics().setDepth(EBENE.fliegende - 1);
  }

  zeichne(): void {
    this.zeit++;
    this.hinten.clear();
    this.vorne.clear();
    for (const g of this.welt.gegner) {
      if (g instanceof Kluppe && !g.gefangen) this.kordel(g);
      if (g instanceof Sockenkoenig || g instanceof Oberlurch) this.warne(g);
      if (g instanceof Grosser) this.lebensbalken(g);
      if (g instanceof Kleinlurch && g.heim && !g.gefangen) this.heimweg(g);
    }
    for (const w of this.welt.wirkungen.laufende) {
      if (w instanceof Schwall) this.wasser(w);
      else this.wind(w as Luftstoss);
    }
  }

  private kordel(k: Kluppe): void {
    const x = Math.round(k.daheim.x);
    const oben = Math.round(k.daheim.y) - 14;
    const unten = Math.round(k.y) - 13;
    if (unten <= oben) return;
    this.hinten.fillStyle(Number(kordel)).fillRect(x, oben + OBEN, 1, 1);
    // Die Schnur geht vom Haken zur Kluppe, auch wenn die gerade schräg heimkehrt.
    const schritte = Math.max(1, unten - oben);
    for (let i = 0; i <= schritte; i++) this.hinten.fillRect(Math.round(x + ((k.x - x) * i) / schritte), oben + i + OBEN, 1, 1);
  }

  /** Beim Ducken ein Schatten, wo er landen wird. Vor dem Rollen Pfeile, wohin es geht. */
  private warne(k: Sockenkoenig | Oberlurch): void {
    if (k.lage === 'plustert') {
      this.vorne.fillStyle(Number(warnfarbe), this.zeit % 10 < 6 ? 0.9 : 0.4);
      for (let n = 0; n < 3; n++) {
        const x = k.x + k.richtung * (k.halb + 10 + n * 12 + (this.zeit % 12));
        for (let i = 0; i < 5; i++) this.vorne.fillRect(Math.round(x + k.richtung * i), 21 * 8 - 14 + OBEN + i, 1, 9 - 2 * i);
      }
    }
    if (k.lage === 'duckt' || k.lage === 'springt') {
      const an = this.zeit % 10 < 6;
      this.hinten.fillStyle(Number(warnfarbe), an ? 0.75 : 0.35).fillRect(Math.round(k.zielX - k.halb), 21 * 8 - 3 + OBEN, Math.round(k.halb * 2), 3);
    }
  }

  /** Ein paar Staubkörner zwischen dem Kleinen und dem Großen */
  private heimweg(g: Kleinlurch): void {
    this.hinten.fillStyle(Number(warnfarbe), 0.7);
    for (let i = 1; i < 6; i++) {
      const t = (i + (this.zeit % 20) / 20) / 6;
      this.hinten.fillRect(Math.round(g.x + (g.herr.x - g.x) * t), Math.round(g.y - 6 + (g.herr.y - g.herr.hoehe / 2 - g.y + 6) * t) + OBEN, 2, 2);
    }
  }

  private lebensbalken(k: Grosser): void {
    const b = leben.breite;
    const [x, y] = [160 - b / 2, ANSICHT.kopfHoehe + 3];
    this.vorne.fillStyle(0x2e2832).fillRect(x - 1, y - 1, b + 2, 6);
    this.vorne.fillStyle(0x6a4a52).fillRect(x, y, b, 4);
    this.vorne.fillStyle(Number(k.wuetend ? leben.wuetend : leben.farbe)).fillRect(x, y, Math.ceil((b * k.leben) / k.voll), 4);
    this.vorne.fillStyle(0xffffff, 0.5).fillRect(x, y, Math.ceil((b * k.leben) / k.voll), 1);
  }

  private wasser(w: Schwall): void {
    w.spur.forEach((o, i) => {
      const naechster = w.spur[i + 1] ?? o;
      const faellt = Math.abs(naechster.y - o.y) > 1.2;
      const hoch = Math.max(2, Math.round(7 - (i * 5) / w.spur.length + Math.sin((this.zeit - i) * 0.7)));
      const [x, y] = [Math.round(o.x), Math.round(o.y) + OBEN];
      if (Math.abs(naechster.y - o.y) > 60) return;
      const breit = faellt ? 5 : 3;
      this.vorne.fillStyle(TIEF, 0.8).fillRect(x - Math.floor(breit / 2), y - hoch, breit, faellt ? hoch + 3 : hoch);
      this.vorne.fillStyle(HELL).fillRect(x - Math.floor(breit / 2), y - hoch, breit, 1);
      if ((i * 7 + this.zeit) % 11 < 2) this.vorne.fillStyle(SCHAUM).fillRect(x, y - hoch - 1, 2, 2);
    });
    const kopf = w.spur[0];
    if (!kopf) return;
    this.vorne.fillStyle(SCHAUM);
    for (let i = 0; i < 5; i++) this.vorne.fillRect(Math.round(kopf.x) + w.richtung * (i % 3) - 1, Math.round(kopf.y) + OBEN - 2 - i * 2 + (this.zeit % 3), 3, 2);
  }

  private wind(w: Luftstoss): void {
    const { halbeHoehe } = WERTE.wind;
    this.vorne.fillStyle(Number(windfarbe), 0.85);
    for (let i = 0; i < 9; i++) {
      const y = Math.round(w.y) + OBEN - halbeHoehe + i * 2 + (i % 2);
      const lang = 12 + ((i * 13) % 17);
      const spitze = w.x - w.richtung * Math.abs(i - 4) * 3;
      const ende = w.richtung > 0 ? Math.max(w.vonX, spitze - lang) : Math.min(w.vonX, spitze + lang);
      this.vorne.fillRect(Math.round(Math.min(spitze, ende)), y, Math.round(Math.abs(spitze - ende)), 1);
    }
  }
}
