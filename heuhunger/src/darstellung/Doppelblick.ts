import type * as Phaser from 'phaser';
import { teilen } from '../../daten/zuzweit.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import type { Figurkoerper } from '../welt/Figurkoerper';
import { KACHEL, mitteX, unten } from '../welt/geometrie';
import type { Welt } from '../welt/Welt';
import { Ausblick, grenzen, HOEHE_IM_BILD } from './Blickfang';
import type { Ausschnitt, Blickfeld } from './Blickfeld';
import { EBENE, NAME } from './ebenen';

const TEMPO = { x: 7, y: 5 };

interface Haelfte {
  kamera: Phaser.Cameras.Scene2D.Camera;
  x: number;
  y: number;
}

/**
 * Kameras zu zweit. Eigentlich gibt es immer zwei Hälften: Sind die Figuren nah beisammen,
 * schließen sie nahtlos aneinander an und ergeben ein gemeinsames Bild. Entfernen sie sich,
 * folgt jede Hälfte ihrer Figur, die linke der Figur weiter links.
 * Eine dritte Kamera zeichnet Anzeige, Blasen und Tafeln darüber, die hängen nicht an der Welt.
 */
export class Doppelblick implements Blickfeld {
  ausschnitte: Ausschnitt[] = [];
  /** Sollen die Hälften gerade auseinandergehen? */
  private geteilt = false;
  /** Schließen die Hälften gerade nahtlos an? */
  private nahtlos = true;
  private links: Figurkoerper;
  private rechts: Figurkoerper;
  private readonly haelften: [Haelfte, Haelfte];
  private readonly schirm: Phaser.Cameras.Scene2D.Camera;
  private readonly linie: Phaser.GameObjects.Graphics;
  private readonly ausblick = new Ausblick();
  private readonly verteile = (): void => this.teileZu();

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly welt: Welt,
  ) {
    [this.links, this.rechts] = [...welt.figuren].sort((a, b) => mitteX(a) - mitteX(b));
    const { main } = szene.cameras;
    this.haelften = [{ kamera: main, x: 0, y: 0 }, { kamera: szene.cameras.add(0, 0), x: 0, y: 0 }];
    this.schirm = szene.cameras.add(0, 0);
    this.linie = szene.add.graphics().setScrollFactor(0).setDepth(EBENE.trennlinie);
    this.entscheide();
    this.nahtlos = !this.geteilt;
    this.ziele().forEach((z, i) => Object.assign(this.haelften[i], z));
    this.zeichne(0, { x: 0, y: 0 });
    this.teileZu();
    // Nach jedem Bild: Auch was gerade erst entstanden ist, etwa eine Tafel, kommt zur richtigen Kamera.
    szene.events.on('postupdate', this.verteile);
    // Die Szene behält ihre Lauscher über einen Neustart hinweg, sonst mischt sich dieser hier ins nächste Level ein.
    szene.events.once('shutdown', () => szene.events.off('postupdate', this.verteile));
  }

  fuer(f: Figurkoerper): Ausschnitt {
    return this.nahtlos || f === this.links ? this.ausschnitte[0] : this.ausschnitte[1];
  }

  zeichne(dt: number, beben: { x: number; y: number }): void {
    const { width, height } = this.szene.scale;
    const halb = width / 2;
    const muffin = this.welt.hole('muffin');
    if (muffin && this.schautInDieFerne) this.ausblick.schaue(dt, muffin, this.einzeln(muffin, 0), this.letzte);
    this.entscheide();
    const ziele = this.ziele();
    this.haelften.forEach((h, i) => {
      h.x += (ziele[i].x - h.x) * Math.min(1, dt * TEMPO.x);
      h.y += (ziele[i].y - h.y) * Math.min(1, dt * TEMPO.y);
    });
    const [l, r] = this.haelften;
    if (this.geteilt) this.nahtlos = false;
    else this.nahtlos ||= Math.abs(r.x - l.x - halb) < 1.5 && Math.abs(r.y - l.y) < 1.5;
    if (this.nahtlos) [r.x, r.y] = [l.x + halb, l.y];

    this.ausschnitte = (this.nahtlos ? [l] : [l, r]).map((h, i) => {
      const { oben, unten: u } = grenzen(this.szene, this.welt);
      return { x: Math.round(h.x), y: Math.round(h.y), breite: this.nahtlos ? width : halb, bildX: i * halb, senkrecht: u <= oben ? 1 : (h.y - oben) / (u - oben) };
    });
    r.kamera.setVisible(!this.nahtlos);
    this.ausschnitte.forEach((a, i) => {
      this.haelften[i].kamera.setViewport(a.bildX, 0, a.breite, height).setScroll(a.x + beben.x, a.y + beben.y);
    });
    this.schirm.setViewport(0, 0, width, height);
    this.linie.clear();
    if (!this.nahtlos) this.linie.fillStyle(FARBE.dunkel).fillRect(halb - 1, 0, 2, height);
  }

  /** Räumt alles weg, was es allein nicht braucht. */
  loese(): void {
    this.szene.events.off('postupdate', this.verteile);
    this.linie.destroy();
    this.szene.cameras.remove([this.haelften[1].kamera, this.schirm]);
    this.haelften[0].kamera.setViewport(0, 0, this.szene.scale.width, this.szene.scale.height);
    for (const o of this.szene.children.list) o.cameraFilter = 0;
  }

  // --- Wohin -----------------------------------------------------------------------

  /** Auseinander oder zusammen? Die zwei Schwellen liegen auseinander, damit das Bild nicht flackert. */
  private entscheide(): void {
    if (mitteX(this.rechts) < mitteX(this.links) - (this.geteilt ? teilen.seitentausch : 0)) this.tausche();
    const [l, r] = [this.einzeln(this.links), this.einzeln(this.rechts)];
    const luecke = r - l - this.szene.scale.width / 2;
    const g = grenzen(this.szene, this.welt);
    // Steht das Bild ohnehin still, ist die ganze Höhe immer zu sehen.
    const hoch = g.oben === g.unten ? 0 : Math.abs(unten(this.links) - unten(this.rechts));
    const muffin = this.welt.hole('muffin');
    const schautWeg = this.schautInDieFerne && muffin !== undefined && muffin.deckung && muffin.sinnZeit > teilen.ausblickSekunden;
    if (schautWeg || luecke > teilen.abstand || hoch > teilen.hoehe) this.geteilt = true;
    else if (luecke < teilen.vereinen && hoch < teilen.hoeheVereinen && this.ausblick.ruht) this.geteilt = false;
  }

  /** Schaut Muffin für Brownie, bleibt das Bild bei ihr: Sie soll ja sehen, was da leuchtet. */
  private get schautInDieFerne(): boolean {
    return this.welt.level.blickNoetig === undefined;
  }

  private tausche(): void {
    [this.links, this.rechts] = [this.rechts, this.links];
    if (this.nahtlos) return;
    const [l, r] = this.haelften;
    [l.x, l.y, r.x, r.y] = [r.x, r.y, l.x, l.y];
  }

  /** Linker Rand einer Hälfte, die nur dieser Figur folgt. */
  private einzeln(f: Figurkoerper, ausblick = f.wer === 'muffin' ? this.ausblick.weite : 0): number {
    return Math.max(0, Math.min(this.letzte, mitteX(f) - this.szene.scale.width / 4)) + ausblick;
  }

  /** Der am weitesten rechts mögliche linke Rand einer Hälfte. */
  private get letzte(): number {
    return this.welt.karte.breite * KACHEL - this.szene.scale.width / 2;
  }

  private ziele(): { x: number; y: number }[] {
    const { width, height } = this.szene.scale;
    const g = grenzen(this.szene, this.welt);
    const hoehe = (y: number): number => Math.max(g.oben, Math.min(g.unten, y - height * HOEHE_IM_BILD));
    const beide = [this.links, this.rechts];
    if (this.geteilt) return beide.map((f) => ({ x: this.einzeln(f), y: hoehe(unten(f)) }));
    const x = Math.max(0, Math.min(g.rechts, (mitteX(beide[0]) + mitteX(beide[1]) - width) / 2));
    const y = hoehe((unten(beide[0]) + unten(beide[1])) / 2);
    return [{ x, y }, { x: x + width / 2, y }];
  }

  // --- Wer zeichnet was ---------------------------------------------------------------

  /** Welt in beide Hälften, der Hintergrund je Hälfte eigens, alles Feste nur auf den Schirm. */
  private teileZu(): void {
    const [l, r] = this.haelften.map((h) => h.kamera.id);
    const s = this.schirm.id;
    for (const o of this.szene.children.list) {
      const fest = (o as unknown as { scrollFactorX?: number }).scrollFactorX === 0;
      if (o.name === NAME.hintergrund[0]) o.cameraFilter = r | s;
      else if (o.name === NAME.hintergrund[1]) o.cameraFilter = l | s;
      else o.cameraFilter = fest && o.name !== NAME.jeHaelfte ? l | r : s;
    }
  }
}
