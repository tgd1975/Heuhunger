import type * as Phaser from 'phaser';
import { BREITE, HOEHE } from '../../../gemeinsam/rahmen/spiel';
import { ANSICHT, EBENE, OBEN } from '../ansicht';
import type { Welt } from '../welt/Welt';
import { FELD, WERTE } from '../welt/werte';

const F = ANSICHT.finster;
const NAME = 'hatschi-finsternis';

/** Legt Dunkel übers Bild und schneidet Lichtkreise hinein. Brettkanten und Augen schimmern trotzdem durch. */
export class Finsternis {
  private readonly textur: Phaser.Textures.CanvasTexture;
  private readonly kanten: Phaser.GameObjects.Graphics;
  private readonly augen: Phaser.GameObjects.Graphics;
  private zeit = 0;

  constructor(
    szene: Phaser.Scene,
    private readonly welt: Welt,
  ) {
    if (szene.textures.exists(NAME)) szene.textures.remove(NAME);
    this.textur = szene.textures.createCanvas(NAME, BREITE, HOEHE)!;
    szene.add.image(0, 0, NAME).setOrigin(0).setDepth(EBENE.effekte - 1);
    this.kanten = szene.add.graphics().setDepth(EBENE.effekte - 1);
    this.augen = szene.add.graphics().setDepth(EBENE.effekte - 1);
    this.maleKanten();
  }

  zeichne(): void {
    this.zeit++;
    const { figuren, bad, beute, wirkungen, gegner } = this.welt;
    const stift = this.textur.context;
    stift.globalCompositeOperation = 'source-over';
    stift.clearRect(0, 0, BREITE, HOEHE);
    stift.fillStyle = F.farbe;
    stift.fillRect(0, ANSICHT.kopfHoehe, BREITE, HOEHE);
    stift.globalCompositeOperation = 'destination-out';
    const flackert = Math.sin(this.zeit * 0.1) * 1.5;
    for (const f of figuren) if (f.zustand !== 'draussen') this.licht(f.x, f.mitteY, F.figur + flackert);
    for (const b of bad.blasen) this.licht(b.x, b.y, b.r + F.blase + flackert);
    for (const f of [...beute.futter, ...beute.fliegende]) this.licht(f.x, f.y - 5, F.futter);
    for (const w of wirkungen.laufende) this.licht(w.x, w.y, F.figur);
    if (this.welt.ablauf.roboter) this.licht(this.welt.ablauf.roboter.x, this.welt.ablauf.roboter.y, F.figur);
    // Ist alles sauber, geht das Licht an.
    if (this.welt.ablauf.phase !== 'spielt') stift.clearRect(0, 0, BREITE, HOEHE);
    this.textur.refresh();
    this.maleAugen(gegner.filter((g) => !g.gefangen));
    this.kanten.setVisible(this.welt.ablauf.phase === 'spielt');
  }

  /** Drei Stufen statt eines weichen Verlaufs, passend zu den Pixeln. */
  private licht(x: number, y: number, r: number): void {
    const stift = this.textur.context;
    for (const [weit, staerke] of F.stufen) {
      stift.fillStyle = `rgb(0 0 0 / ${staerke})`;
      const rr = Math.round(r * weit);
      for (let dy = -rr; dy <= rr; dy += 2) {
        const halb = Math.round(Math.sqrt(rr * rr - dy * dy));
        stift.fillRect(Math.round(x) - halb, Math.round(y) + OBEN + dy, halb * 2, 2);
      }
    }
  }

  private maleAugen(liste: Welt['gegner']): void {
    this.augen.clear();
    if (this.welt.ablauf.phase !== 'spielt') return;
    for (const g of liste) {
      if ((this.zeit + g.nr * 37) % 170 < 6) continue; // blinzeln
      const [x, y] = [Math.round(g.x) + g.richtung, Math.round(g.y) - 8 + OBEN];
      this.augen.fillStyle(g.gereizt ? 0xffa090 : 0xfff8d8).fillRect(x - 4, y, 3, 3).fillRect(x + 1, y, 3, 3);
      this.augen.fillStyle(0x1c1830).fillRect(x - 3 + (g.richtung > 0 ? 1 : 0), y + 1, 1, 1).fillRect(x + 2 + (g.richtung > 0 ? 1 : 0), y + 1, 1, 1);
    }
  }

  private maleKanten(): void {
    const { karte } = this.welt;
    this.kanten.fillStyle(Number(F.kante), F.kanteStaerke);
    for (let z = 1; z < WERTE.feld.zeilen; z++) {
      for (let s = 0; s < WERTE.feld.spalten; s++) if (karte.traegt(s, z) && !karte.traegt(s, z - 1)) this.kanten.fillRect(s * FELD, z * FELD + OBEN, FELD, 1);
    }
  }
}
