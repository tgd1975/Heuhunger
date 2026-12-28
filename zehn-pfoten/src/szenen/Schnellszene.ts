import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { neuesBild } from '../../../gemeinsam/grafik/bilder';
import { BREITE } from '../../../gemeinsam/rahmen/spiel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { geraeusch, klick, starteMusik } from '../../../gemeinsam/ton';
import daten from '../../daten/buehne.json';
import werte from '../../daten/werte.json';
import { speichere, stand } from '../ablage';
import { hoere } from '../eingabe/ohr';
import { Kopfzeile } from '../oberflaeche/Kopfzeile';
import { sekunden, t } from '../oberflaeche/texte';
import { Wortschild } from '../oberflaeche/Wortschild';
import { Schnell } from '../uebung/Schnell';
import { geschafftBis } from '../uebung/stand';
import { tempo } from '../uebung/Wortfolge';
import { fortschritte, wortzeit } from '../uebung/wortzeiten';
import { hinweisZuFehler } from './hinweise';
import { zumErgebnis, zumMenue } from './wege';

const { von: VON, bis: BIS, ich: ICH, rekord: REKORD } = daten.rennen;

/** Beliebte Wörter gegen die eigene Bestzeit. Die alte Zeit läuft als Brownie mit. */
export class Schnellszene extends Phaser.Scene {
  private schnell!: Schnell;
  private schild!: Wortschild;
  private kopf!: Kopfzeile;
  private oben!: Pixeltext;
  private unten!: Pixeltext;
  private ich!: Phaser.GameObjects.Image;
  private rekord!: Phaser.GameObjects.Image;
  private bekannt = 0;
  /** Die Zeit läuft erst ab dem ersten Buchstaben, vorher darf man lesen. */
  private seit?: number;

  constructor() {
    super('schnell');
  }

  create(): void {
    starteMusik('auslauf');
    this.bekannt = 0;
    this.seit = undefined;
    this.add.image(0, 0, 'pfoten-tisch').setOrigin(0);
    const zurueck = (): void => {
      speichere();
      zumMenue(this);
    };
    this.kopf = new Kopfzeile(this, zurueck, t('menue_schnell'));
    this.oben = new Pixeltext(this, 0, 28, ' ', FARBE.schrift);
    this.unten = new Pixeltext(this, 0, 76, ' ', FARBE.schrift);
    this.schild = new Wortschild(this);
    this.bahn(ICH, t('schnell_du'));
    this.bahn(REKORD, t('schnell_rekord'));
    this.ich = neuesBild(this, VON, ICH, 'kopf_muffin');
    this.rekord = neuesBild(this, VON, REKORD, 'kopf_brownie');
    this.schnell = new Schnell(geschafftBis(stand), stand.tasten, stand.woerter, Math.random, performance.now());
    hoere(this, { zeichen: (z, fest) => this.tippe(z, fest), steuer: (s) => s === 'zurueck' && zurueck() });
    this.zeige();
  }

  override update(): void {
    const best = this.bestzeit();
    this.rekord.setVisible(best !== undefined);
    const lief = this.seit === undefined ? 0 : performance.now() - this.seit;
    this.rekord.setX(Math.round(VON + (BIS - VON) * Math.min(1, best ? lief / best : 0)));
  }

  private bahn(y: number, name: string): void {
    const g = this.add.graphics();
    g.fillStyle(FARBE.holzDunkel).fillRect(VON - 14, y + 8, BIS - VON + 34, 4).fillStyle(FARBE.holzHell).fillRect(VON - 14, y + 8, BIS - VON + 34, 1);
    new Pixeltext(this, 8, y - 3, name, FARBE.hell);
    neuesBild(this, BIS + 16, y + 3, 'salat');
  }

  private bestzeit(): number | undefined {
    const e = this.schnell.eintrag;
    return e && wortzeit(stand.woerter, e.text, this.schnell.genau)?.best;
  }

  private tippe(z: string, feststell: boolean): void {
    const jetzt = performance.now();
    if (this.seit === undefined && z !== ' ') {
      this.seit = jetzt;
      this.schnell.beginneNeu(jetzt);
    }
    const { soll, text, anzeige } = this.schnell.zeile;
    const kannte = this.bestzeit() !== undefined;
    const antwort = this.schnell.tippe(z, jetzt);
    if (antwort === 'egal') return;
    if (antwort === 'falsch') {
      geraeusch('mutlos');
      this.unten.setze(hinweisZuFehler(soll, z, feststell) ?? ' ').zentriere(BREITE / 2);
      return;
    }
    klick();
    if (antwort === 'fertig') {
      if (kannte) this.bekannt += 1;
      const { ms, rekord } = this.schnell.letztes!;
      this.schild.flieg(anzeige);
      geraeusch(rekord ? 'leckerli' : 'salat');
      this.unten.setze(t(rekord ? 'schnell_geschlagen' : 'wort_fertig', { wort: text, zeit: sekunden(ms) })).zentriere(BREITE / 2);
      this.seit = undefined;
      if (this.schnell.fertig) return this.fertig();
    }
    this.zeige();
  }

  private zeige(): void {
    const { schnell } = this;
    this.schild.zeige(schnell.zeile);
    this.kopf.zeigeFortschritt(schnell.nr / werte.schnell.anzahl);
    this.ich.setX(Math.round(VON + ((BIS - VON) * schnell.zeile.stelle) / schnell.zeile.text.length));
    const best = this.bestzeit();
    this.oben.setze(best ? t('schnell_best', { zeit: sekunden(best) }) : t('schnell_neu')).zentriere(BREITE / 2);
  }

  private fertig(): void {
    speichere();
    geraeusch('fertig');
    this.kopf.zeigeFortschritt(1);
    const { zeichen, gleich, ms } = this.schnell.bilanz;
    const vergleiche = fortschritte(stand.woerter, this.schnell.woerter, this.schnell.genau, werte.ablauf.zeigtWoerter);
    this.time.delayedCall(700, () =>
      zumErgebnis(this, { art: 'schnell', nr: 0, gleich, zeichen, tempo: tempo(zeichen, ms), vergleiche, rekorde: this.schnell.rekorde, bekannt: this.bekannt }));
  }
}
