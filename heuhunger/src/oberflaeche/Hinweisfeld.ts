import type * as Phaser from 'phaser';
import { EBENE } from '../darstellung/ebenen';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext, ZEILENHOEHE } from '../../../gemeinsam/schrift/Pixeltext';
import { umbrich } from '../../../gemeinsam/schrift/schrift';

const HOECHSTBREITE = 270;
/** Mehr Zeilen verdecken unten die Figuren. In einer schmalen Bildhälfte kommt das vor, dann steht der Text oben. */
const ZEILEN_UNTEN = 3;
const OBEN = 24;

/** Dunkle Fläche mit Text am unteren Bildrand, in einer Bildhälfte notfalls oben. */
export class Hinweisfeld {
  private readonly grund: Phaser.GameObjects.Graphics;
  private readonly text: Pixeltext;
  private jetzt = '';

  constructor(private readonly szene: Phaser.Scene) {
    this.grund = szene.add.graphics().setScrollFactor(0).setDepth(EBENE.anzeige);
    this.text = new Pixeltext(szene, 0, 0, ' ', FARBE.hell).fest().setDepth(EBENE.anzeige + 1).setVisible(false);
  }

  /** Beim nächsten Mal auf jeden Fall neu zeichnen. */
  vergiss(): void {
    this.jetzt = '\n';
  }

  /** Mittig zwischen `von` und `bis`. */
  zeige(saetze: string[], von: number, bis: number): void {
    const neu = saetze.length ? `${von}/${bis}/${saetze.join('\n')}` : '';
    if (neu === this.jetzt) return;
    this.jetzt = neu;
    this.grund.clear();
    this.text.setVisible(neu !== '');
    if (!neu) return;
    const platz = bis - von;
    const zeilen = saetze.flatMap((z) => umbrich(z, Math.min(HOECHSTBREITE, platz - 10)));
    const h = zeilen.length * ZEILENHOEHE + 5;
    const { width, height } = this.szene.scale;
    const schmal = platz <= width / 2;
    const y = schmal && zeilen.length > ZEILEN_UNTEN ? OBEN : height - h - 2;
    this.text.setze(zeilen, FARBE.hell, true).zentriere(von + platz / 2).setY(y + 2);
    const b = this.text.breite + 12;
    this.grund.fillStyle(FARBE.dunkel, 0.82).fillRect(this.text.x - 6, y, b, h).fillRect(this.text.x - 7, y + 1, b + 2, h - 2);
  }
}
