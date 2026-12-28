import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import type { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { klick, starteMusik } from '../../../gemeinsam/ton';
import { ANSICHT } from '../ansicht';
import { AUFTRITTE, auftrittVon, type Auftrittsschritt } from '../auftritte';
import { baueLevelbild } from '../darstellung/Levelbild';
import { Vorfuehrung, type Boss } from '../darstellung/Vorfuehrung';
import { beruehrung, steuerung } from '../eingabe';
import { LEVEL } from '../leveldaten';
import { sitzordnung } from '../spielstand';
import { Karte } from '../welt/Karte';
import { musikFuer } from '../zimmer';
import { imSpiel } from './rahmen';
import { Vorhang } from './Vorhang';
import type { Spieldaten } from './wege';

const { bildMs, einrastenMs, hoechstens } = ANSICHT.schrittweite;
const TAFEL = { b: 292, h: 50, y: 6 };
/** Der Knopf zum Überspringen liegt rechts unten auf der Tafel. */
const KNOPF = { b: 96, h: 16 };

/** Vor einem Boss: Er stellt sich vor, und die eigene Figur macht vor, wie man ihn besiegt. */
export class Auftritt extends Phaser.Scene {
  private daten!: Spieldaten;
  private schritte: Auftrittsschritt[] = [];
  private nr = 0;
  private vorfuehrung!: Vorfuehrung;
  private zeilen: Pixeltext[] = [];
  private weiter!: Pixeltext;
  private vorrat = 0;
  private geht = false;

  constructor() {
    super('auftritt');
  }

  create(daten: Spieldaten): void {
    this.daten = daten;
    this.vorrat = 0;
    this.geht = false;
    const { id, name } = LEVEL[daten.level];
    this.schritte = auftrittVon(id)!;
    imSpiel(false);
    beruehrung.zeige([]);
    starteMusik(musikFuer(id));
    baueLevelbild(this, new Karte(LEVEL[daten.level]));
    this.vorfuehrung = new Vorfuehrung(this, id as Boss, daten.durchgang === 'zuzweit' ? sitzordnung() : [daten.durchgang]);
    const tafel = new Holztafel(this, TAFEL.b, TAFEL.h).setY(TAFEL.y) as Holztafel;
    tafel.schreibe(4, name, FARBE.warnung);
    this.zeilen = [15, 25].map((y) => tafel.schreibe(y, ' '));
    this.weiter = tafel.schreibe(37, ' ', FARBE.warnung);
    const ueber = tafel.schreibe(37, `▶▶ ${AUFTRITTE.ueberspringen}`, FARBE.tafel);
    ueber.setX(TAFEL.b - 8 - ueber.breite);
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => (this.aufKnopf(p) ? this.los() : this.blaettere()));
    steuerung.leere();
    this.zeige(0);
  }

  update(_zeit: number, delta: number): void {
    this.vorrat += Math.abs(delta - bildMs) < einrastenMs ? bildMs : Math.min(delta, bildMs * hoechstens);
    while (this.vorrat >= bildMs - 0.01) {
      this.vorrat -= bildMs;
      this.vorfuehrung.schritt();
    }
    if (this.geht) return;
    steuerung.lies();
    if (steuerung.nimm('pause')) this.los();
    else if (steuerung.nimmIrgendeine()) this.blaettere();
    else if (this.vorfuehrung.vorbei) this.zeige(Math.min(this.nr + 1, this.schritte.length - 1));
  }

  private get letzter(): boolean {
    return this.nr === this.schritte.length - 1;
  }

  /** Der letzte Schritt läuft im Kreis, bis jemand drückt. */
  private zeige(nr: number): void {
    this.nr = nr;
    const { zeigt, text } = this.schritte[nr];
    this.vorfuehrung.beginne(zeigt);
    this.zeilen.forEach((z, i) => z.setze(text[i] ?? ' ').zentriere(TAFEL.b / 2));
    this.weiter.setze(`▶ ${this.letzter ? AUFTRITTE.los : AUFTRITTE.weiter}`).setX(8);
  }

  private blaettere(): void {
    if (this.geht) return;
    if (this.letzter) return this.los();
    klick();
    this.zeige(this.nr + 1);
  }

  private los(): void {
    if (this.geht) return;
    this.geht = true;
    klick();
    Vorhang.wechsle(this, () => this.scene.start('spiel', this.daten));
  }

  private aufKnopf(p: Phaser.Input.Pointer): boolean {
    const [rechts, unten] = [(this.scale.width + TAFEL.b) / 2, TAFEL.y + TAFEL.h];
    return p.x > rechts - KNOPF.b && p.x < rechts && p.y > unten - KNOPF.h && p.y < unten;
  }
}
