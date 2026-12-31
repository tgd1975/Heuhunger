import type * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import ALLGEMEIN from '../../daten/texte/allgemein.json';
import { gibtEs, teil } from '../darstellung/laden';
import { BUCHSTABEN, RUECKSEITE, toeneVon } from '../welt/melodien';
import type { Paar, Wort, Zauber } from '../welt/typen';
import type { Welt } from '../welt/Welt';
import { brich } from '../welt/zeilen';

const TIEFE = 650;
/** Linke obere Ecke des offenen Hefts */
const ORT = { x: 22, y: 6, b: 278, h: 140 };
const SEITE = { links: 26, rechts: 161, breite: 134 };
const ZEILE = { oben: 24, hoehe: 27 };
const DOPPELSEITEN: (Paar | 'woerter')[][] = [
  ['auf', 'hell', 'leicht'],
  ['hart', 'laut', 'woerter'],
];
/** Wohin man im Heft tippen kann */
export const HEFTFELDER = {
  weiter: [28, 114, 80, 22],
  loesung: [164, 112, 130, 22],
} as const;

/** Das offene Pfeifheft. Es verdeckt die Klangstäbe nicht: Man kann ablesen und gleichzeitig pfeifen. */
export class Heft {
  private teile: Phaser.GameObjects.GameObject[] = [];
  private gezeigt = '';

  constructor(private readonly szene: Phaser.Scene) {}

  zeichne(w: Welt, loesung: string | undefined): void {
    const lage = w.seite
      ? `seite|${w.seite}`
      : w.heft.offen
        ? JSON.stringify([w.heft.seite, w.heft.loesung && loesung, w.stand.heft])
        : '';
    if (lage === this.gezeigt) return;
    this.gezeigt = lage;
    for (const t of this.teile) t.destroy();
    this.teile = [];
    if (!lage) return;
    this.grund();
    if (w.seite) this.einzelseite(w.seite);
    else this.doppelseite(w, loesung);
  }

  private grund(): void {
    if (gibtEs(this.szene, 'heftseite')) {
      this.bild(ORT.x, ORT.y, 'heftseite');
      return;
    }
    const g = this.flaeche();
    g.fillStyle(0x5c3a5c).fillRect(ORT.x, ORT.y + 2, ORT.b, ORT.h - 2);
    g.fillStyle(FARBE.blase).fillRect(SEITE.links, ORT.y, SEITE.breite, ORT.h - 5).fillRect(SEITE.rechts, ORT.y, SEITE.breite, ORT.h - 5);
    g.fillStyle(0xe2d2bc);
    for (let z = 0; z < 3; z++) for (const x of [SEITE.links, SEITE.rechts]) g.fillRect(x + 4, ORT.y + 43 + z * ZEILE.hoehe, SEITE.breite - 8, 1);
  }

  /** Vorne im Heft steht die erste Seite rechts, hinten die letzte links: nie über den Falz. */
  private einzelseite(text: string): void {
    const zeilen = brich(text, 30);
    const seite = text === ALLGEMEIN.heft.erste ? SEITE.rechts : SEITE.links;
    zeilen.forEach((zeile, i) =>
      this.schreibe(0, 0, zeile)
        .zentriere(seite + SEITE.breite / 2)
        .setY(Math.round(74 - (zeilen.length * 11) / 2 + i * 11)),
    );
  }

  private doppelseite(w: Welt, loesung: string | undefined): void {
    this.schreibe(SEITE.links + 6, 12, ALLGEMEIN.heft.vorwaerts, FARBE.tafel);
    this.schreibe(SEITE.rechts + 6, 12, ALLGEMEIN.heft.rueckwaerts, FARBE.tafel);
    DOPPELSEITEN[w.heft.seite].forEach((was, nr) => {
      const y = ZEILE.oben + nr * ZEILE.hoehe;
      if (was === 'woerter') return this.woerter(w, y);
      if (!w.kann(was)) return;
      this.melodie(w, was, SEITE.links, y);
      const rueck = RUECKSEITE[was];
      // Die rechte Seite bleibt leer, bis man sie selbst gepfiffen hat.
      if (w.stand.heft.rueck.includes(rueck)) this.melodie(w, rueck, SEITE.rechts, y);
    });
    this.schreibe(SEITE.links + 6, 121, `${ALLGEMEIN.heft.weiter} ${w.heft.seite ? '◀' : '▶'}`, FARBE.tafel);
    if (gibtEs(this.szene, 'heftzettel')) this.bild(167, 116, 'heftzettel');
    else this.flaeche().fillStyle(0xecce96).fillRect(167, 116, 122, 14);
    this.schreibe(0, 120, ALLGEMEIN.heft.loesung).zentriere(228);
    if (w.heft.loesung && loesung) this.zeigeLoesung(loesung);
  }

  private zeigeLoesung(text: string): void {
    const zeilen = brich(text, 36);
    const h = zeilen.length * 11 + 9;
    const y = 112 - h;
    const g = this.flaeche();
    g.fillStyle(0xb08454).fillRect(39, y - 1, 244, h + 2);
    g.fillStyle(0xecce96).fillRect(40, y, 242, h);
    zeilen.forEach((zeile, i) => this.schreibe(0, y + 5 + i * 11, zeile).zentriere(161));
  }

  private melodie(w: Welt, zauber: Zauber, x: number, y: number): void {
    this.schreibe(x + 5, y + 8, ALLGEMEIN.zauber[zauber]);
    const fach = gibtEs(this.szene, 'toenchen-leer');
    toeneVon(w.melodien, zauber).forEach((ton, i) => {
      const tx = x + 50 + i * 12;
      if (fach) this.bild(tx, y + 5, 'toenchen-leer');
      else this.flaeche().fillStyle(0xf0e4cc).fillRect(tx, y + 5, 10, 12);
      this.schreibe(tx + 2, y + 7, BUCHSTABEN[ton]);
    });
    if (w.stand.heft.wirkungen.includes(zauber)) {
      const name = `wirkung-${w.wer}-${zauber}`;
      if (gibtEs(this.szene, name)) this.bild(x + 104, y + 1, name);
    }
  }

  private woerter(w: Welt, y: number): void {
    const gefunden: Wort[] = w.stand.heft.woerter;
    gefunden.forEach((wort, i) => this.schreibe(SEITE.links + 5 + i * 34, y + 8, ALLGEMEIN.woerter[wort]));
  }

  private bild(x: number, y: number, name: string): void {
    const t = teil(this.szene, name);
    this.teile.push(this.szene.add.image(x, y, t.textur, t.rahmen).setOrigin(0).setScrollFactor(0));
    (this.teile.at(-1) as Phaser.GameObjects.Image).setDepth(TIEFE + this.teile.length / 1000);
  }

  private flaeche(): Phaser.GameObjects.Graphics {
    const g = this.szene.add.graphics().setScrollFactor(0);
    this.teile.push(g);
    // Was später dazukommt, liegt oben.
    g.setDepth(TIEFE + this.teile.length / 1000);
    return g;
  }

  private schreibe(x: number, y: number, text: string, farbe: number = FARBE.schrift): Pixeltext {
    const t = new Pixeltext(this.szene, x, y, text, farbe).fest();
    this.teile.push(t);
    t.setDepth(TIEFE + this.teile.length / 1000);
    return t;
  }
}
