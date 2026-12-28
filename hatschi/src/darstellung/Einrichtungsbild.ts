import type * as Phaser from 'phaser';
import { ANSICHT, EBENE, OBEN } from '../ansicht';
import { kachelbild } from '../grafik';
import type { Broeselstueck } from '../welt/Broeselbretter';
import type { Welt } from '../welt/Welt';
import { FELD, WERTE } from '../welt/werte';

const { trommel } = ANSICHT;
const [GANZ, KNIRSCHT, RESTE] = [0, 2, 3];

/** Bröselbretter, Federn und die Waschtrommel. */
export class Einrichtungsbild {
  private readonly broesel: { stueck: Broeselstueck; bild: Phaser.GameObjects.Sprite }[];
  private readonly federn: Phaser.GameObjects.Sprite[];
  private readonly trommel?: Phaser.GameObjects.Sprite;
  private readonly lampen?: Phaser.GameObjects.Graphics;
  private zeit = 0;
  /** Wie weit sich die Trommel schon gedreht hat, in Bildern */
  private dreh = 0;

  constructor(
    szene: Phaser.Scene,
    private readonly welt: Welt,
  ) {
    const { einrichtung, karte } = welt;
    this.broesel = einrichtung.broesel.stuecke.map((stueck) => ({
      stueck,
      bild: szene.add.sprite(stueck.spalte * FELD, OBEN + stueck.zeile * FELD, 'hatschi-kacheln', 0).setOrigin(0).setDepth(EBENE.bretter),
    }));
    this.federn = einrichtung.federn.map((f) => szene.add.sprite(f.x, f.y + OBEN, 'hatschi-feder', 0).setOrigin(0.5, 1).setDepth(EBENE.futter));
    if (karte.daten.umschwungAlle === undefined) return;
    this.trommel = szene.add.sprite(trommel.x, trommel.y, 'hatschi-trommel', 0).setDepth(EBENE.kulisse + 1).setAlpha(0.8);
    this.lampen = szene.add.graphics().setDepth(EBENE.kulisse + 1);
  }

  zeichne(): void {
    this.zeit++;
    for (const { stueck, bild } of this.broesel) this.zeichneStueck(stueck, bild);
    this.welt.einrichtung.federn.forEach((f, i) => {
      const seit = WERTE.federn.schwingt - f.schwingt;
      this.federn[i].setFrame(f.schwingt <= 0 ? 0 : seit < 2 ? 1 : seit < 10 || (seit > 14 && seit < 18) ? 2 : seit < 14 ? 1 : 0);
    });
    this.zeichneTrommel();
  }

  private zeichneStueck(s: Broeselstueck, bild: Phaser.GameObjects.Sprite): void {
    const { fehlt, waechstNach } = WERTE.broesel;
    const rest = fehlt - s.uhr;
    // Kurz bevor es wieder da ist, blinken die Reste.
    const sichtbar = s.lage !== 'weg' || rest > waechstNach || this.zeit % 8 < 4;
    const nr = s.lage === 'ganz' ? GANZ + (s.spalte % 2) : s.lage === 'knirscht' ? KNIRSCHT : RESTE;
    const zittert = s.lage === 'knirscht' && this.zeit % 4 < 2 ? 1 : 0;
    bild.setFrame(kachelbild('broesel', nr)).setVisible(sichtbar);
    bild.setPosition(s.spalte * FELD + zittert, OBEN + s.zeile * FELD + (s.lage === 'knirscht' ? Math.floor(s.uhr / 14) : 0));
  }

  /** Dreht sich in Richtung der Strömung. Vor dem Umschwung bremst und rüttelt sie, und ein Pfeil zeigt, wohin es geht. */
  private zeichneTrommel(): void {
    const { trommel: bild, lampen, welt } = this;
    if (!bild || !lampen) return;
    const bis = welt.einrichtung.bisUmschwung ?? Infinity;
    const warnt = bis < WERTE.umschwung.warnzeit;
    const richtung = welt.karte.andersherum ? -1 : 1;
    this.dreh += warnt ? (0.09 * bis) / WERTE.umschwung.warnzeit : 0.09;
    // Vier Bilder sind ein Sechstel der Runde, dann beginnt es scheinbar von vorn.
    bild.setFrame((((Math.floor(this.dreh) * richtung) % 4) + 4) % 4);
    bild.setPosition(trommel.x + (warnt && this.zeit % 4 < 2 ? 1 : 0), trommel.y);
    lampen.clear();
    const an = !warnt || this.zeit % 12 < 6;
    const zeigt = warnt ? -richtung : richtung;
    if (!an) return;
    lampen.fillStyle(warnt ? 0xe05040 : 0x9ce0a0);
    for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) lampen.fillRect(trommel.anzeigeX + zeigt * (k * 9 - 9 + i) - (zeigt < 0 ? 1 : 0), trommel.anzeigeY - 3 + i, 1, 7 - 2 * i);
  }
}
