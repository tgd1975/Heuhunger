import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { BREITE } from '../../../gemeinsam/rahmen/spiel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { geraeusch, klick, stoppeMusik } from '../../../gemeinsam/ton';
import buehne from '../../daten/buehne.json';
import { speichere, stand } from '../ablage';
import { Buehne } from '../darstellung/Buehne';
import { Haende } from '../darstellung/Haende';
import { Schriftbild } from '../darstellung/Schriftbild';
import { Tastatur } from '../darstellung/Tastatur';
import { tastentext } from '../darstellung/tastenlage';
import { breite, HOEHE as SCHRIFTHOEHE } from '../darstellung/tippschrift';
import { hoere } from '../eingabe/ohr';
import { Kopfzeile } from '../oberflaeche/Kopfzeile';
import { t } from '../oberflaeche/texte';
import { Finden } from '../uebung/Finden';
import { zaehltGross } from '../uebung/lektionen';
import { schliesseAb } from '../uebung/stand';
import { istGross } from '../uebung/zeichen';
import { hinweisZuFehler, tastenZu } from './hinweise';
import { zumErgebnis, zurLektion, type Lektionsdaten } from './wege';

const MASS = 4;
const KARTE = { frei: 0, gut: 1, falsch: 2 };

/** Teil 1: Ein Buchstabe erscheint, der Finger dazu leuchtet immer, die Taste zuerst gleich, dann immer später. */
export class Findenszene extends Phaser.Scene {
  private nr = 1;
  private finden!: Finden;
  private buehne!: Buehne;
  private tastatur!: Tastatur;
  private haende?: Haende;
  private kopf!: Kopfzeile;
  private karte!: Phaser.GameObjects.Sprite;
  private buchstabe!: Schriftbild;
  private meldung!: Pixeltext;
  private kartenblitz?: Phaser.Time.TimerEvent;

  constructor() {
    super('finden');
  }

  init(daten: Lektionsdaten): void {
    this.nr = daten.nr;
  }

  create(): void {
    stoppeMusik();
    this.buehne = new Buehne(this);
    this.tastatur = new Tastatur(this).zeigeGelernte(this.nr);
    this.haende = stand.finger ? new Haende(this) : undefined;
    const zurueck = (): void => {
      speichere();
      zurLektion(this, this.nr);
    };
    this.kopf = new Kopfzeile(this, zurueck);
    this.karte = this.add.sprite(buehne.karte.x, buehne.karte.y, 'pfoten-karte', KARTE.frei).setOrigin(0);
    this.buchstabe = new Schriftbild(this, 0, buehne.karte.y + 2, 12, SCHRIFTHOEHE).setScale(MASS);
    this.meldung = new Pixeltext(this, 0, 86, ' ', FARBE.hell);
    this.finden = new Finden(this.nr, stand.tasten, Math.random, performance.now());
    hoere(this, { zeichen: (z, fest) => this.tippe(z, fest), steuer: (s) => s === 'zurueck' && zurueck() });
    this.zeige();
  }

  override update(): void {
    const { finden } = this;
    const hinweis = finden.zeigtHinweis(performance.now());
    this.tastatur.zeigeHinweis(hinweis ? tastenZu(finden.soll, zaehltGross(this.nr)) : []);
    this.haende?.zeige(finden.fertig ? undefined : finden.soll, zaehltGross(this.nr));
    const gross = zaehltGross(this.nr) && istGross(finden.soll);
    this.kopf.schreibe(t(finden.soll === ' ' ? 'finden_leer' : gross ? 'finden_gross' : hinweis ? 'finden_neu' : 'finden_such'));
  }

  private tippe(z: string, feststell: boolean): void {
    const { soll } = this.finden;
    const antwort = this.finden.tippe(z, performance.now());
    if (antwort === 'egal') return;
    if (antwort === 'falsch') {
      this.tastatur.leuchte(z, 'falsch');
      this.blitzKarte(KARTE.falsch);
      this.buehne.schuettle();
      geraeusch('mutlos');
      this.melde(hinweisZuFehler(soll, z, feststell));
      return;
    }
    klick();
    this.tastatur.leuchte(z, 'gut');
    this.blitzKarte(KARTE.gut);
    this.melde();
    if (this.finden.erledigt % 6 === 0) this.buehne.lobe();
    this.zeige();
    if (antwort === 'fertig') this.fertig();
  }

  private zeige(): void {
    const { finden } = this;
    this.kopf.zeigeFortschritt(finden.erledigt / finden.anzahl);
    const text = finden.soll === ' ' ? tastentext(' ') : finden.soll;
    this.buchstabe.einfarbig(text, buehne.farben.tinte).setX(Math.round(BREITE / 2 - (breite(text) * MASS) / 2));
  }

  private melde(text = ' '): void {
    this.meldung.setze(text).zentriere(BREITE / 2);
  }

  private blitzKarte(bild: number): void {
    this.kartenblitz?.remove();
    this.karte.setFrame(bild);
    this.kartenblitz = this.time.delayedCall(200, () => this.karte.setFrame(KARTE.frei));
  }

  private fertig(): void {
    const geschafft = schliesseAb(stand, this.nr, 'finden');
    speichere();
    geraeusch('fertig');
    const { gleich, anzahl } = this.finden;
    this.time.delayedCall(500, () => zumErgebnis(this, { art: 'finden', nr: this.nr, gleich, zeichen: anzahl, geschafft }));
  }
}
