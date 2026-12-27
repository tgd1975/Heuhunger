import type * as Phaser from 'phaser';
import { raender } from '../anzeige';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { EBENE } from '../darstellung/ebenen';
import type { Welt } from '../welt/Welt';
import { levelpunkte } from '../punkte';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';

const H = 15;
const KOPF = 23;
/** Beim Wettfressen steht neben jedem Kopf, was diese Figur gefressen hat. */
const KOPF_MIT_ZAHL = 48;
const ZEITLEISTE = 44;

/** Die Leiste oben: Gesammeltes links, die beiden Köpfe rechts, im Garten Punkte und Restzeit. */
export class Anzeige {
  private readonly grund: Phaser.GameObjects.Graphics;
  private readonly bilder: Phaser.GameObjects.Image[] = [];
  private readonly salat?: Pixeltext;
  private readonly leckerli?: Pixeltext;
  private readonly punkte?: Pixeltext;
  private readonly koepfe: { bild: Phaser.GameObjects.Image; folgt: Phaser.GameObjects.Image; zahl?: Pixeltext }[];
  private links = 0;
  private rechts = 0;
  private breiteLinks = 0;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly welt: Welt,
    private readonly wettfressen = false,
  ) {
    this.grund = szene.add.graphics().setScrollFactor(0).setDepth(EBENE.anzeige);
    const text = (): Pixeltext => new Pixeltext(szene, 0, 0, ' ', FARBE.hell).fest().setDepth(EBENE.anzeige + 2);
    if (welt.zaehle('salat').alle > 0) {
      this.bild('symbol_salat');
      this.salat = text();
    }
    if (welt.zaehle('leckerli').alle > 0) {
      this.bild('symbol_leckerli');
      this.leckerli = text();
    }
    if (wettfressen) this.punkte = undefined;
    else if (welt.level.zeit) {
      this.bild('gaensebluemchen');
      this.punkte = text();
    } else this.punkte = text();
    this.koepfe = welt.figuren.map((f) => ({
      bild: this.fest(neuesBild(szene, 0, 0, `kopf_${f.wer}`)),
      folgt: this.fest(neuesBild(szene, 0, 0, 'note')),
      zahl: wettfressen ? text() : undefined,
    }));
    this.ordne();
  }

  /** Nach jeder Änderung der Bildgröße oder der Touch-Knöpfe. */
  ordne(): void {
    const { oben } = raender();
    const breite = this.szene.scale.width;
    this.links = Math.max(3, oben.links + 2);
    this.rechts = breite - Math.max(3, oben.rechts + 2);
    const platz = this.wettfressen ? KOPF_MIT_ZAHL : KOPF;
    this.koepfe.forEach((k, i) => {
      const x = this.rechts - (this.koepfe.length - i) * platz + 12;
      k.zahl?.setPosition(x + 14, 6);
      k.bild.setPosition(x, 11);
      k.folgt.setPosition(x + 8, 21);
    });
  }

  /** Nimmt die ganze Leiste weg, etwa um sie für eine Person neu aufzubauen. */
  loese(): void {
    const texte = [this.salat, this.leckerli, this.punkte, ...this.koepfe.map((k) => k.zahl)];
    for (const o of [this.grund, ...this.bilder, ...texte, ...this.koepfe.flatMap((k) => [k.bild, k.folgt])]) o?.destroy();
  }

  zeichne(): void {
    const w = this.welt;
    let x = this.links + 3;
    const reihe: [Pixeltext | undefined, string][] = [
      [this.salat, String(w.zaehle('salat').da)],
      [this.leckerli, `${w.zaehle('leckerli').da}/${w.zaehle('leckerli').alle}`],
      [this.punkte, w.level.zeit ? String(w.punkte) : `${levelpunkte(w).gesammelt} P`],
    ];
    let nr = 0;
    for (const [text, wert] of reihe) {
      if (!text) continue;
      const bild = this.bilder.at(nr++);
      bild?.setPosition(x + bild.width / 2, 10.5);
      const platz = bild ? bild.width + 3 : 0;
      text.setze(wert).setPosition(x + platz, 6);
      x += platz + text.breite + 7;
    }
    this.breiteLinks = Math.max(0, x - this.links - 4);
    this.maleGrund(x);
    w.figuren.forEach((f, i) => {
      const aktiv = w.gespielte.includes(f);
      this.koepfe[i].zahl?.setze(String(f.ernte));
      this.koepfe[i].bild.setAlpha(aktiv ? 1 : w.getrennt ? 0 : 0.6);
      this.koepfe[i].folgt.setVisible(!aktiv && f.folgt);
    });
  }

  private maleGrund(x: number): void {
    const { grund, welt } = this;
    grund.clear().fillStyle(FARBE.dunkel, 0.55);
    if (this.breiteLinks > 4) grund.fillRect(this.links, 3, this.breiteLinks, H).fillRect(this.links - 1, 4, this.breiteLinks + 2, H - 2);
    const zeit = welt.level.zeit;
    if (zeit) this.maleZeit(x + 2, 1 - Math.min(1, welt.zeit / zeit));
    welt.figuren.forEach((f, i) => {
      if (welt.getrennt && !welt.gespielte.includes(f)) return;
      const { x: kx } = this.koepfe[i].bild;
      grund.fillStyle(FARBE.dunkel, 0.55).fillRect(kx - 11, 2, this.wettfressen ? KOPF_MIT_ZAHL - 2 : 22, 18);
      // Der goldene Zeiger sagt, wen man spielt. Zu zweit weiß das jede Person selbst.
      if (welt.zuZweit || f !== welt.figur) return;
      grund.fillStyle(FARBE.gold).fillRect(kx - 11, 20, 22, 2);
      grund.fillRect(kx - 1, 23, 2, 1).fillRect(kx - 2, 22, 4, 1);
    });
  }

  /** Eine kleine Wiese, über die von links der Zaunschatten kriecht. */
  private maleZeit(x: number, rest: number): void {
    const g = this.grund;
    const knapp = rest < 0.17 && Math.floor(this.welt.zeit * 4) % 2 === 0;
    g.fillStyle(FARBE.dunkel, 0.55).fillRect(x, 3, ZEITLEISTE + 4, H);
    g.fillStyle(knapp ? FARBE.warnung : FARBE.salatHell).fillRect(x + 2, 7, ZEITLEISTE, 7);
    const dunkel = Math.round((1 - rest) * ZEITLEISTE);
    g.fillStyle(FARBE.dunkel, 0.75).fillRect(x + 2, 7, dunkel, 7);
    for (let i = 0; i < ZEITLEISTE; i += 5) g.fillStyle(FARBE.holzHell).fillRect(x + 3 + i, 5, 2, 3);
  }

  private bild(name: string): void {
    this.bilder.push(this.fest(neuesBild(this.szene, 0, 0, name)));
  }

  private fest(b: Phaser.GameObjects.Image): Phaser.GameObjects.Image {
    return b.setScrollFactor(0).setDepth(EBENE.anzeige + 1);
  }
}
