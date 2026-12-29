import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { BREITE, HOEHE } from '../../../gemeinsam/rahmen/spiel';
import { lesezeitSchritte } from '../../../gemeinsam/schrift/lesezeit';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import daten from '../../daten/hinweise.json';
import { EBENE } from '../ansicht';
import { mitTasten } from '../eingabe';
import { hinweisErledigt, merkeHinweis } from '../spielstand';
import type { Ereignis, Spielart } from '../welt/typen';

interface Hinweis {
  text: string;
  bis: string;
  mal?: number;
}

const TAGE = daten.tage as Record<string, Hinweis[]>;
const ANLASS = daten.anlass as Record<string, string>;

/** Kurze Sätze ganz unten, jeder nur, bis man es einmal getan hat. */
export class Hinweise {
  private readonly liste: Hinweis[];
  private readonly grund: Phaser.GameObjects.Graphics;
  private readonly text: Pixeltext;
  private readonly kennung: string;
  private readonly zuZweit: boolean;
  /** Anlässe, die in dieser Spielart nichts zu sagen haben */
  private readonly ohne: string[];
  private gezaehlt = 0;
  /** Ein Einwurf drängt sich vor, bis man ihn gelesen hat. */
  private einwurf = false;
  /** So lange liest man noch, was gerade dasteht */
  private liest = 0;
  /** Was dasteht, ist schon getan und geht weg, sobald es gelesen ist. */
  private getan = false;

  constructor(szene: Phaser.Scene, tag: string, art: Spielart) {
    this.zuZweit = art !== 'allein';
    this.ohne = (daten.ohne as Record<string, string[]>)[art] ?? [];
    // Allein hat jeder Tag seine Hinweise, zu zweit jede Spielart.
    const zuZweit = art === 'miteinander' ? { kennung: 'miteinander', liste: daten.miteinander } : { kennung: 'duell', liste: daten.duell };
    this.kennung = this.zuZweit ? zuZweit.kennung : tag;
    this.liste = hinweisErledigt(this.kennung) ? [] : [...(this.zuZweit ? zuZweit.liste : (TAGE[tag] ?? []))];
    this.grund = szene.add.graphics().setDepth(EBENE.kopf);
    this.text = new Pixeltext(szene, 0, HOEHE - 9, ' ', FARBE.hell).setDepth(EBENE.kopf);
    this.zeige();
  }

  hoere(e: Ereignis): void {
    if (e.art === 'tuer') return this.schweige();
    // Ein dringender Anlass drängt sich auch vor den, der gerade dasteht.
    const platz = !this.einwurf || daten.dringend.includes(e.art);
    if (e.art in ANLASS && !this.ohne.includes(e.art) && platz && !hinweisErledigt(e.art)) {
      merkeHinweis(e.art);
      this.zeige(ANLASS[e.art], true);
    }
    const jetzt = this.liste[0];
    // Ein Stapel zählt erst ab zwei gleichen Dingen.
    if (!jetzt || jetzt.bis !== e.art || (e.art === 'stapel' && e.anzahl < 2) || ++this.gezaehlt < (jetzt.mal ?? 1)) return;
    this.gezaehlt = 0;
    this.liste.shift();
    if (!this.liste.length) merkeHinweis(this.kennung);
    if (this.einwurf) return;
    // Kommt gleich der nächste Satz, ist der jetzt wichtiger. Der letzte darf fertig gelesen werden.
    if (this.liest && !this.liste.length) this.getan = true;
    else this.zeige();
  }

  zeichne(): void {
    if (!this.liest || --this.liest) return;
    if (this.einwurf || this.getan) this.zeige();
  }

  /** Der Tag ist um: Hinter der Abrechnung hilft kein Hinweis mehr. Was noch nicht getan ist, kommt beim nächsten Mal wieder. */
  private schweige(): void {
    this.liste.length = 0;
    this.zeige();
  }

  private zeige(text = this.liste[0]?.text, einwurf = false): void {
    this.einwurf = einwurf;
    this.getan = false;
    this.liest = text ? lesezeitSchritte(mitTasten(text, this.zuZweit)) : 0;
    this.grund.clear();
    this.text.setVisible(!!text);
    if (!text) return;
    this.text.setze(mitTasten(text, this.zuZweit)).zentriere(BREITE / 2);
    this.grund.fillStyle(FARBE.dunkel).fillRect(this.text.x - 6, HOEHE - 10, this.text.breite + 12, 10);
    this.grund.fillStyle(FARBE.holz).fillRect(this.text.x - 6, HOEHE - 10, this.text.breite + 12, 1);
  }
}
