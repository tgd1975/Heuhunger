import * as Phaser from 'phaser';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { BREITE } from '../../../gemeinsam/rahmen/spiel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { geraeusch, klick } from '../../../gemeinsam/ton';
import buehne from '../../daten/buehne.json';
import tastatur from '../../daten/tastatur.json';
import { stand } from '../ablage';
import { Schriftbild } from '../darstellung/Schriftbild';
import { breite } from '../darstellung/tippschrift';
import { hoere } from '../eingabe/ohr';
import { Kopfzeile } from '../oberflaeche/Kopfzeile';
import { t } from '../oberflaeche/texte';
import { lektion, lektionen } from '../uebung/lektionen';
import { hatTeil, istFrei, naechsteLektion, TEILE } from '../uebung/stand';
import type { Steuerung } from '../uebung/zeichen';
import { gross } from '../uebung/zeichen';
import { zumMenue, zurLektion } from './wege';

const { spalten, x: X, y: Y, breite: B, hoehe: H, luft: LUFT, unten: UNTEN } = buehne.lektionswahl;
const beschriftung: Record<string, string> = tastatur.beschriftung;

/** Alle zehn Lektionen mit ihren neuen Tasten. Vier Punkte zeigen, welche Teile schon gemacht sind. */
export class Lektionswahl extends Phaser.Scene {
  private auswahl = 1;
  private rahmen!: Phaser.GameObjects.Graphics;
  private titel!: Pixeltext;

  constructor() {
    super('lektionen');
  }

  create(): void {
    this.add.image(0, 0, 'pfoten-tisch').setOrigin(0);
    new Kopfzeile(this, () => zumMenue(this), t('lektionen'));
    this.auswahl = naechsteLektion(stand);
    for (const l of lektionen) this.zeichneKarte(l.nr);
    this.rahmen = this.add.graphics();
    const brett = this.add.graphics();
    maleHolz(brett, 30, UNTEN, 224, 17);
    this.titel = new Pixeltext(this, 0, UNTEN + 4, ' ', FARBE.schrift);
    this.waehle(this.auswahl);
    hoere(this, { steuer: (s) => this.steuer(s) });
  }

  private ort(nr: number): { x: number; y: number } {
    const i = nr - 1;
    return { x: X + (i % spalten) * (B + LUFT), y: Y + Math.floor(i / spalten) * (H + LUFT) };
  }

  private zeichneKarte(nr: number): void {
    const { x, y } = this.ort(nr);
    const frei = istFrei(stand, nr);
    const g = this.add.graphics();
    maleHolz(g, x, y, B, H);
    if (!frei) g.fillStyle(FARBE.holzDunkel).fillRect(x + 1, y + 1, B - 2, H - 3);
    const farbe = frei ? FARBE.schrift : FARBE.tafel;
    new Pixeltext(this, 0, y + 3, String(nr), farbe).zentriere(x + B / 2);
    const tasten = lektion(nr).neu.map((n) => beschriftung[n] ?? gross(n));
    const zeilen = tasten.length > 4 ? [tasten.slice(0, 4), tasten.slice(4)] : [tasten];
    zeilen.forEach((zeile, i) => {
      const text = zeile.join(' ');
      new Schriftbild(this, x + Math.round((B - breite(text)) / 2), y + (zeilen.length > 1 ? 13 : 19) + i * 13, B).einfarbig(text, frei ? buehne.farben.tinte : buehne.farben.aufZu);
    });
    TEILE.forEach((teil, i) => {
      const px = x + B / 2 - 21 + i * 14;
      if (hatTeil(stand, nr, teil)) neuesBild(this, px, y + H - 9, 'stern');
      else g.fillStyle(FARBE.tafel).fillRect(px - 1, y + H - 10, 3, 3);
    });
    const flaeche = this.add.zone(x, y, B, H).setOrigin(0).setInteractive({ cursor: 'pointer' });
    flaeche.on('pointerover', () => this.waehle(nr));
    flaeche.on('pointerup', () => this.oeffne());
  }

  private waehle(nr: number): void {
    this.auswahl = nr;
    const { x, y } = this.ort(nr);
    this.rahmen.clear().lineStyle(2, FARBE.hell).strokeRect(x - 1, y - 1, B + 2, H + 2);
    const text = istFrei(stand, nr) ? t('lektion', { nr, titel: lektion(nr).titel }) : t('gesperrt', { nr: nr - 1 });
    this.titel.setze(text).zentriere(BREITE / 2 - 18);
  }

  private steuer(s: Steuerung): void {
    const schritt = { hoch: -spalten, runter: spalten, links: -1, rechts: 1 }[s as 'hoch' | 'runter' | 'links' | 'rechts'];
    if (schritt && this.auswahl + schritt >= 1 && this.auswahl + schritt <= lektionen.length) {
      klick();
      this.waehle(this.auswahl + schritt);
    }
    if (s === 'ok') this.oeffne();
    if (s === 'zurueck') zumMenue(this);
  }

  private oeffne(): void {
    if (!istFrei(stand, this.auswahl)) return geraeusch('steckt');
    klick();
    zurLektion(this, this.auswahl);
  }
}
