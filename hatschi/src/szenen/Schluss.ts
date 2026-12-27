import * as Phaser from 'phaser';
import type { Wer } from '../../../gemeinsam/figuren/wer';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { textbreite } from '../../../gemeinsam/schrift/schrift';
import { geraeusch, starteMusik } from '../../../gemeinsam/ton';
import { Badegast } from '../darstellung/Badegast';
import { beruehrung, steuerung } from '../eingabe';
import { Auswahl } from '../oberflaeche/Auswahl';
import { schreibeGross } from '../oberflaeche/grossschrift';
import { bestleistung } from '../spielstand';
import { mit, texte } from '../texte';
import { imSpiel } from './rahmen';
import { starteSpiel, type Schlussdaten } from './wege';

const T = texte.schluss;
const B = 188;
const WAHL_Y = 74;

/** Nach dem letzten Level der Probe. */
export class Schluss extends Phaser.Scene {
  private gaeste: Badegast[] = [];
  private auswahl!: Auswahl;

  constructor() {
    super('schluss');
  }

  create({ durchgang, punkte, rekord }: Schlussdaten): void {
    imSpiel(false);
    beruehrung.zeige([]);
    starteMusik('badetag');
    geraeusch('fertig');
    this.add.image(0, 0, 'hatschi-menue').setOrigin(0);
    const wer: Wer[] = durchgang === 'zuzweit' ? ['muffin', 'brownie'] : [durchgang];
    this.gaeste = wer.map((w) => new Badegast(this, w, w === 'muffin' ? 30 : 290, 170, w === 'muffin' ? 1 : -1));
    schreibeGross(this, 160, 12, T.titel, 2, FARBE.auswahl);

    const tafel = new Holztafel(this, B, 108).setY(36) as Holztafel;
    const summe = punkte.muffin + punkte.brownie;
    tafel.schreibe(8, mit(T.punkte, summe)).setScale(2).setX(B / 2 - textbreite(mit(T.punkte, summe)));
    if (wer.length > 1) tafel.schreibe(28, wer.map((w) => `${texte.figuren[w]} ${punkte[w]}`).join('   '), FARBE.tafel);
    tafel.schreibe(42, rekord ? T.rekord : mit(T.best, bestleistung(durchgang)), rekord ? FARBE.warnung : FARBE.schrift);
    tafel.schreibe(56, T.rest, FARBE.tafel);
    const punkteliste: [string, () => void][] = [
      [T.nochmal, () => starteSpiel(this, durchgang, 0)],
      [T.menue, () => this.scene.start('menue', { durchgang })],
    ];
    const felder = punkteliste.map(([, tue], i) => ({ x: 40, y: WAHL_Y + i * 15, b: B - 80, h: 14, tue }));
    this.auswahl = new Auswahl(tafel, felder, punkteliste[1][1]);
    punkteliste.forEach(([text], i) => tafel.schreibe(felder[i].y + 2, text));
    steuerung.leere();
  }

  update(_zeit: number, ms: number): void {
    steuerung.lies();
    this.auswahl.lies(steuerung);
    this.gaeste.forEach((g) => g.zeichne(ms));
  }
}
