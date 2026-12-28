import * as Phaser from 'phaser';
import type { Wer } from '../../../gemeinsam/figuren/wer';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { geraeusch, starteMusik } from '../../../gemeinsam/ton';
import futter from '../../daten/futter.json';
import { beruehrung, steuerung } from '../eingabe';
import { figurbild, gegnerbild } from '../grafik';
import { schreibeGross } from '../../../gemeinsam/oberflaeche/grossschrift';
import { bestleistung, type Durchgang } from '../spielstand';
import { mit, texte } from '../texte';
import type { Gegnerart } from '../welt/typen';
import { imSpiel } from './rahmen';
import { zurKarte } from './wege';

const T = texte.abspann;
/** Wer nacheinander vorbeizieht, passend zu den Namen */
const PARADE: (Gegnerart | 'roboter')[] = ['lurch', 'hupflurch', 'flankerl', 'einzelsocke', 'kluppe', 'roboter'];
const BODEN = 153;
/** Die Namen stehen unter dem Zug, damit sie das Gemüse nicht verdecken. */
const NAMEN = 158;
/** Weiter rechts liegen die Knöpfe. */
const NAMEN_BIS = 236;
const ABSTAND = 74;
const TEMPO = 0.62;
const ZEILE_BILDER = 210;
const NIES_ALLE = 260;

/** Nach dem Oberlurch: alle frisch gebadeten Gegner ziehen vorbei, dahinter die beiden, und das Gemüse wird weniger. */
export class Abspann extends Phaser.Scene {
  private daten!: { durchgang: Durchgang; summe: number };
  private uhr = 0;
  private zug: { bild: Phaser.GameObjects.Sprite; name?: Phaser.GameObjects.Container; ab: number; art: string }[] = [];
  private gemuese: Phaser.GameObjects.Image[] = [];
  private text?: Phaser.GameObjects.Container[];
  private zeile = -1;
  private geht = false;

  constructor() {
    super('abspann');
  }

  create(daten: { durchgang: Durchgang; summe: number }): void {
    this.daten = daten;
    this.uhr = 0;
    this.zeile = -1;
    this.geht = false;
    this.text = undefined;
    imSpiel(false);
    beruehrung.zeige([]);
    starteMusik('abspann');
    this.add.image(0, 0, 'hatschi-abspann').setOrigin(0);
    schreibeGross(this, 160, 8, T.titel, 2, FARBE.auswahl);
    // Hinten liegt der ganze Gemüseberg.
    this.gemuese = Array.from({ length: 34 }, (_, i) => {
      const reihe = i < 14 ? 0 : i < 24 ? 1 : i < 31 ? 2 : 3;
      const nr = i - [0, 14, 24, 31][reihe];
      return neuesBild(this, 160 + (nr - [6.5, 4.5, 3, 1][reihe]) * 13, 138 - reihe * 9, futter.stufen[(i * 3 + reihe) % futter.stufen.length].bild).setOrigin(0.5, 1).setDepth(4 - reihe);
    });
    this.zug = PARADE.map((art, i) => ({
      art,
      ab: i * ABSTAND,
      bild: this.add.sprite(-40, BODEN, `hatschi-${art}`, art === 'roboter' ? 0 : gegnerbild('sauber')).setOrigin(0.5, 1).setDepth(10),
      name: schreibeGross(this, 0, NAMEN, T.namen[i], 1).setDepth(11),
    }));
    const wer: Wer[] = daten.durchgang === 'zuzweit' ? ['muffin', 'brownie'] : [daten.durchgang];
    wer.forEach((w, i) => this.zug.push({ art: w, ab: PARADE.length * ABSTAND + 14 + i * 34, bild: this.add.sprite(-40, BODEN, `hatschi-${w}`).setOrigin(0.5, 1).setDepth(12) }));
    this.input.on('pointerup', () => this.weiter());
    steuerung.leere();
  }

  update(_zeit: number, ms: number): void {
    this.uhr += Math.min(4, ms / 16.667);
    this.ziehe();
    this.iss();
    this.erzaehle();
    steuerung.lies();
    if (steuerung.nimmIrgendeine()) this.weiter();
  }

  private get schlussAb(): number {
    return T.zeilen.length * ZEILE_BILDER;
  }

  /** Der Zug geht links hinein, rechts hinaus und dann wieder von vorn. */
  private ziehe(): void {
    const laenge = 320 + PARADE.length * ABSTAND + 120;
    for (const z of this.zug) {
      const weg = this.uhr * TEMPO - z.ab;
      const x = weg < 0 ? -40 : (weg % laenge) - 30;
      const schritt = Math.floor((this.uhr + z.ab) / 8) % 2;
      const huepf = Math.abs(Math.sin((this.uhr + z.ab) * 0.13)) * (z.art === 'hupflurch' ? 14 : z.art === 'flankerl' ? 22 : 4);
      z.bild.setPosition(Math.round(x), Math.round(BODEN - huepf - (z.art === 'roboter' ? 10 : 0)));
      if (z.art === 'roboter') z.bild.setFrame(schritt);
      else if (z.art === 'muffin' || z.art === 'brownie') {
        const niest = (this.uhr + z.ab) % NIES_ALLE < 16;
        z.bild.setY(BODEN).setFrame(figurbild(niest ? 'niesen' : huepf > 2.6 ? 'laufen' : 'haube')).setScale(niest ? 1.2 : 1, niest ? 0.85 : 1);
        if (niest && x > 0 && x < 320 && !z.bild.getData('nies')) this.niese(z.art, x);
        z.bild.setData('nies', niest);
      }
      z.name?.setX(Math.round(x - z.name.getData('breite') / 2)).setVisible(x > 24 && x + z.name.getData('breite') / 2 < NAMEN_BIS);
    }
  }

  private niese(wer: string, x: number): void {
    geraeusch(`nieser_${wer}`);
    const blase = this.add.sprite(x + 14, BODEN - 9, wer === 'muffin' ? 'hatschi-blase-klein' : 'hatschi-blase-gross').setDepth(13).setScale(0.5);
    this.tweens.add({ targets: blase, x: x + 60, scale: 1, duration: 600, ease: 'Cubic.easeOut' });
    this.tweens.add({ targets: blase, y: -20, delay: 400, duration: 4200, ease: 'Sine.easeIn', onComplete: () => blase.destroy() });
  }

  /** Alle paar Sekunden fehlt wieder ein Stück vom Berg. */
  private iss(): void {
    const weg = Math.min(this.gemuese.length - 3, Math.floor(this.uhr / 42));
    this.gemuese.forEach((g, i) => {
      const da = i < this.gemuese.length - weg;
      if (g.visible && !da) geraeusch('knabbern');
      g.setVisible(da);
    });
  }

  private erzaehle(): void {
    const nr = Math.min(T.zeilen.length, Math.floor(this.uhr / ZEILE_BILDER));
    if (nr === this.zeile) return;
    this.zeile = nr;
    this.text?.forEach((t) => t.destroy());
    const { durchgang, summe } = this.daten;
    const zeilen = nr < T.zeilen.length ? T.zeilen[nr] : [mit(T.punkte, summe), mit(T.best, bestleistung(durchgang)), T[durchgang], `▶ ${T.weiter}`];
    if (nr === T.zeilen.length) geraeusch('fertig');
    this.text = zeilen.map((z, i) => schreibeGross(this, 160, 40 + i * 13, z, 1, nr === T.zeilen.length && i === 0 ? FARBE.auswahl : FARBE.hell).setDepth(20));
  }

  /** Der erste Druck springt zum Schluss, der zweite geht zur Karte. */
  private weiter(): void {
    if (this.geht) return;
    if (this.uhr < this.schlussAb) {
      this.uhr = this.schlussAb;
      return;
    }
    this.geht = true;
    zurKarte(this, this.daten.durchgang, 0);
  }
}
