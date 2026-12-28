import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { ANSICHT, EBENE, OBEN } from '../ansicht';
import { blasenbild } from '../grafik';
import { schreibeGross } from '../../../gemeinsam/oberflaeche/grossschrift';

const { tropfen: T } = ANSICHT;
const FARBEN = T.farben.map(Number);

interface Tropfen {
  x: number;
  y: number;
  vx: number;
  vy: number;
  leben: number;
  farbe: number;
  gross: number;
}

interface Zahl {
  bild: Phaser.GameObjects.Container;
  y: number;
  alter: number;
  dauer: number;
  /** Von jeder Rolle gibt es nur eine Zeile, die neue ersetzt die alte. */
  rolle?: string;
  /** Bilder, bis es zu sehen ist */
  warte: number;
}

const zwischen = ([von, bis]: number[]): number => von + Math.random() * (bis - von);

/** Tröpfchen, platzende Ringe und aufsteigende Zahlen. Zufall ist hier erlaubt, es ist nur fürs Auge. */
export class Effekte {
  private readonly stift: Phaser.GameObjects.Graphics;
  private tropfen: Tropfen[] = [];
  private zahlen: Zahl[] = [];
  private ringe: { bild: Phaser.GameObjects.Sprite; alter: number }[] = [];

  constructor(private readonly szene: Phaser.Scene) {
    this.stift = szene.add.graphics().setDepth(EBENE.effekte);
  }

  platze(x: number, y: number, r: number, wucht = 1): void {
    const art = blasenbild(r);
    this.ringe.push({ bild: this.szene.add.sprite(Math.round(x), Math.round(y) + OBEN, `hatschi-platzt-${art}`, 0).setDepth(EBENE.effekte), alter: 0 });
    this.spritze(x, y, Math.round(T.jeBlase * wucht), r * 0.7);
  }

  spritze(x: number, y: number, anzahl: number, weit: number, richtung?: number): void {
    for (let i = 0; i < anzahl; i++) {
      const w = richtung === undefined ? (i / anzahl) * Math.PI * 2 + Math.random() * 0.5 : (richtung > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.3;
      const tempo = zwischen(T.tempo);
      this.tropfen.push({
        x: x + Math.cos(w) * weit,
        y: y + Math.sin(w) * weit,
        vx: Math.cos(w) * tempo,
        vy: Math.sin(w) * tempo - 0.5,
        leben: zwischen(T.leben),
        farbe: FARBEN[Math.floor(Math.random() * FARBEN.length)],
        gross: Math.random() < 0.4 ? 2 : 1,
      });
    }
  }

  schreibe(x: number, y: number, text: string, farbe: number = FARBE.hell, groesse = 1, dauer: number = ANSICHT.zahlDauer): void {
    const bild = schreibeGross(this.szene, x, 0, text, groesse, farbe).setDepth(EBENE.zahlen);
    bild.x = Math.max(12, Math.min(308 - bild.getData('breite'), bild.x));
    // Nicht hinter der Kopfzeile und nicht übereinander
    let hier = Math.max(ANSICHT.kopfHoehe + 14, y + OBEN);
    while (this.zahlen.some((z) => !z.rolle && Math.abs(z.y - hier) < 8 && Math.abs(z.bild.x - bild.x) < 40)) hier += 9;
    this.zahlen.push({ bild, y: hier, alter: 0, dauer, warte: 0 });
  }

  /** Große Schrift, die stehen bleibt. Die zweite Zeile ist kleiner. */
  verkuende(rolle: string, zeilen: string[], farbe: number = FARBE.hell, y: number = ANSICHT.bannerHoehe, dauer: number = ANSICHT.banner, groesse = 2): void {
    this.zahlen = this.zahlen.filter((z) => z.rolle !== rolle || void z.bild.destroy());
    // Das große Wort wartet, bis das von der Kette gelesen ist.
    const kette = rolle === 'kette' ? undefined : this.zahlen.find((z) => z.rolle === 'kette');
    const warte = kette ? Math.max(0, ANSICHT.kettenwort.allein - kette.alter) : 0;
    zeilen.forEach((zeile, i) => {
      const bild = schreibeGross(this.szene, 160, y + i * 22, zeile, i || rolle === 'kette' ? 1 : groesse, i ? FARBE.auswahl : farbe).setDepth(EBENE.zahlen);
      this.zahlen.push({ bild, y: y + i * 22, alter: 0, dauer, rolle, warte });
      bild.setVisible(!warte);
    });
  }

  zeichne(): void {
    this.stift.clear();
    for (const t of this.tropfen) {
      t.vy += T.schwerkraft;
      t.x += t.vx;
      t.y += t.vy;
      t.leben--;
      this.stift.fillStyle(t.farbe).fillRect(Math.round(t.x), Math.round(t.y) + OBEN, t.leben < 8 ? 1 : t.gross, t.leben < 8 ? 1 : t.gross);
    }
    this.tropfen = this.tropfen.filter((t) => t.leben > 0);
    this.ringe = this.ringe.filter((r) => {
      const nr = Math.floor(++r.alter / 3);
      if (nr > 2) r.bild.destroy();
      else r.bild.setFrame(nr);
      return nr <= 2;
    });
    this.zahlen = this.zahlen.filter((z) => {
      if (z.warte > 0) {
        z.warte--;
        return true;
      }
      if (!z.rolle) z.y = Math.max(ANSICHT.kopfHoehe + 2, z.y - ANSICHT.zahlSteigt * Math.max(0, 1 - z.alter / z.dauer));
      z.bild.setY(Math.round(z.y)).setVisible(z.alter < z.dauer - 12 || z.alter % 4 < 2);
      if (++z.alter < z.dauer) return true;
      z.bild.destroy();
      return false;
    });
  }
}
