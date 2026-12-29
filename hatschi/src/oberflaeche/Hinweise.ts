import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { BREITE, HOEHE } from '../../../gemeinsam/rahmen/spiel';
import { lesezeitSchritte } from '../../../gemeinsam/schrift/lesezeit';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import daten from '../../daten/hinweise.json';
import { ANSICHT, EBENE } from '../ansicht';
import { mitTasten } from '../eingabe';
import { hinweisErledigt, merkeHinweis } from '../spielstand';
import type { Karte } from '../welt/Karte';
import type { Ereignis } from '../welt/typen';

interface Hinweis {
  text: string;
  bis: string;
  mal?: number;
}

const HOCH = 10;
const LEVEL = daten.level as Record<string, Hinweis[]>;
const ANLASS = daten.anlass as Record<string, string>;

/** Woran ein Ereignis in `anlass` zu erkennen ist */
function anlassVon(e: Ereignis): string {
  if (e.art === 'besuch') return `besuch:${e.sorte}`;
  if (e.art === 'findet') return `findet:${e.was}`;
  return e.art === 'warnt' ? `warnt:${e.wen}` : e.art;
}

/**
 * Kurze Sätze in der Bodenreihe, jeder nur, bis man es einmal getan hat.
 * Hat der Boden ein Loch, stehen sie unter der Kopfzeile, sonst sähe man das Loch nicht.
 */
export class Hinweise {
  private readonly liste: Hinweis[];
  private readonly grund: Phaser.GameObjects.Graphics;
  private readonly text: Pixeltext;
  private readonly level: string;
  private readonly oben: boolean;
  private gezaehlt = 0;
  /** Ein Einwurf drängt sich vor, bis man ihn gelesen hat. */
  private einwurf = false;
  /** So lange liest man noch, was gerade dasteht */
  private liest = 0;
  /** Was dasteht, ist schon getan und geht weg, sobald es gelesen ist. */
  private getan = false;

  constructor(
    szene: Phaser.Scene,
    karte: Karte,
    private readonly zuZweit: boolean,
  ) {
    this.level = karte.daten.id;
    this.oben = karte.bodenOffen;
    this.liste = hinweisErledigt(this.level) ? [] : [...(LEVEL[this.level] ?? [])];
    this.grund = szene.add.graphics().setDepth(EBENE.kopf);
    this.text = new Pixeltext(szene, 0, this.y + 1, ' ', FARBE.hell).setDepth(EBENE.kopf);
    this.zeige();
  }

  hoere(e: Ereignis): void {
    const anlass = anlassVon(e);
    if (anlass in ANLASS && !this.einwurf && !hinweisErledigt(anlass)) {
      merkeHinweis(anlass);
      this.zeige(ANLASS[anlass], true);
    }
    const jetzt = this.liste[0];
    const art = e.art === 'platzt' && e.gegner ? 'beute' : e.art;
    if (!jetzt || jetzt.bis !== art || ++this.gezaehlt < (jetzt.mal ?? 1)) return;
    this.gezaehlt = 0;
    this.liste.shift();
    if (!this.liste.length) merkeHinweis(this.level);
    if (this.einwurf) return;
    // Kommt gleich der nächste Satz, ist der jetzt wichtiger. Der letzte darf fertig gelesen werden.
    if (this.liest && !this.liste.length) this.getan = true;
    else this.zeige();
  }

  zeichne(): void {
    if (!this.liest || --this.liest) return;
    if (this.einwurf || this.getan) this.zeige();
  }

  /** Oberkante des Streifens */
  private get y(): number {
    return this.oben ? ANSICHT.kopfHoehe : HOEHE - HOCH;
  }

  private zeige(text = this.liste[0]?.text, einwurf = false): void {
    this.einwurf = einwurf;
    this.getan = false;
    this.liest = text ? lesezeitSchritte(mitTasten(text, this.zuZweit)) : 0;
    this.grund.clear();
    this.text.setVisible(!!text);
    if (!text) return;
    this.text.setze(mitTasten(text, this.zuZweit)).zentriere(BREITE / 2);
    const [x, breite] = [this.text.x - 6, this.text.breite + 12];
    this.grund.fillStyle(0x2e2832).fillRect(x, this.y, breite, HOCH);
    // Die helle Kante liegt auf der Seite zum Spielfeld.
    this.grund.fillStyle(0xd09a5c).fillRect(x, this.oben ? this.y + HOCH : this.y, breite, 1);
  }
}
