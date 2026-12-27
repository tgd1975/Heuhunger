import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { BREITE, HOEHE } from '../../../gemeinsam/rahmen/spiel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import daten from '../../daten/hinweise.json';
import { EBENE } from '../ansicht';
import { mitTasten } from '../eingabe';
import { hinweisErledigt, merkeHinweis } from '../spielstand';
import type { Ereignis } from '../welt/typen';

interface Hinweis {
  text: string;
  bis: string;
  mal?: number;
}

const LEVEL = daten.level as Record<string, Hinweis[]>;
const WICKELN = 'wickelt';

/** Kurze Sätze in der Bodenreihe, jeder nur, bis man es einmal getan hat. */
export class Hinweise {
  private readonly liste: Hinweis[];
  private readonly grund: Phaser.GameObjects.Graphics;
  private readonly text: Pixeltext;
  private gezaehlt = 0;
  /** Ein Einwurf, der sich kurz vordrängt */
  private einwurf = 0;

  constructor(
    szene: Phaser.Scene,
    private readonly level: string,
    private readonly zuZweit: boolean,
  ) {
    this.liste = hinweisErledigt(level) ? [] : [...(LEVEL[level] ?? [])];
    this.grund = szene.add.graphics().setDepth(EBENE.kopf);
    this.text = new Pixeltext(szene, 0, HOEHE - 9, ' ', FARBE.hell).setDepth(EBENE.kopf);
    this.zeige();
  }

  hoere(e: Ereignis): void {
    if (e.art === WICKELN && !hinweisErledigt(WICKELN)) {
      merkeHinweis(WICKELN);
      this.einwurf = daten.wickelt.schritte;
      this.zeige(daten.wickelt.text);
    }
    const jetzt = this.liste[0];
    const art = e.art === 'platzt' && e.gegner ? 'beute' : e.art;
    if (!jetzt || jetzt.bis !== art || ++this.gezaehlt < (jetzt.mal ?? 1)) return;
    this.gezaehlt = 0;
    this.liste.shift();
    if (!this.liste.length) merkeHinweis(this.level);
    if (!this.einwurf) this.zeige();
  }

  zeichne(): void {
    if (this.einwurf > 0 && --this.einwurf === 0) this.zeige();
  }

  private zeige(text = this.liste[0]?.text): void {
    this.grund.clear();
    this.text.setVisible(!!text);
    if (!text) return;
    this.text.setze(mitTasten(text, this.zuZweit)).zentriere(BREITE / 2);
    this.grund.fillStyle(0x1e465c).fillRect(this.text.x - 6, HOEHE - 10, this.text.breite + 12, 10);
    this.grund.fillStyle(0x5eaabc).fillRect(this.text.x - 6, HOEHE - 10, this.text.breite + 12, 1);
  }
}
