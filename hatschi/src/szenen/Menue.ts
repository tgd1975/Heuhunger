import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { textbreite } from '../../../gemeinsam/schrift/schrift';
import { starteMusik } from '../../../gemeinsam/ton';
import { Badegast } from '../darstellung/Badegast';
import { beruehrung, HANDY, steuerung, TOUCH } from '../eingabe';
import { Auswahl, type Punkt } from '../oberflaeche/Auswahl';
import { bestleistung, sitzordnung, tauscheSeiten, weiterBei, type Durchgang } from '../spielstand';
import { mit, texte } from '../texte';
import { imSpiel } from './rahmen';
import { starteSpiel } from './wege';

const T = texte.menue;
const DURCHGAENGE: Durchgang[] = ['muffin', 'brownie', 'zuzweit'];
const B = 172;
const OBEN = 54;
const ZEILE = 22;

/** Titel und Auswahl: Muffin allein, Brownie allein, zu zweit. */
export class Menue extends Phaser.Scene {
  private gaeste: Badegast[] = [];
  private tafel?: Holztafel;
  private auswahl!: Auswahl;

  constructor() {
    super('menue');
  }

  create(daten: { durchgang?: Durchgang }): void {
    imSpiel(false);
    beruehrung.zeige([]);
    starteMusik('badetag');
    this.add.image(0, 0, 'hatschi-menue').setOrigin(0);
    this.add.image(160, 4, 'hatschi-titel').setOrigin(0.5, 0);
    this.gaeste = [new Badegast(this, 'muffin', 36, 170, 1), new Badegast(this, 'brownie', 284, 170, -1)];
    this.tafel = undefined;
    steuerung.leere();
    this.zeigeWahl(Math.max(0, DURCHGAENGE.indexOf(daten.durchgang ?? 'muffin')));
  }

  update(_zeit: number, ms: number): void {
    steuerung.lies();
    this.auswahl.lies(steuerung);
    this.gaeste.forEach((g) => g.zeichne(ms));
  }

  private neueTafel(hoehe: number): Holztafel {
    this.tafel?.destroy();
    this.tafel = new Holztafel(this, B, hoehe).setY(OBEN) as Holztafel;
    return this.tafel;
  }

  private zeigeWahl(start: number): void {
    const tafel = this.neueTafel(8 + DURCHGAENGE.length * ZEILE);
    const felder: Punkt[] = DURCHGAENGE.map((d, i) => ({ x: 4, y: 4 + i * ZEILE, b: B - 8, h: ZEILE - 1, tue: () => this.waehle(d) }));
    this.auswahl = new Auswahl(tafel, felder, undefined, start);
    DURCHGAENGE.forEach((d, i) => {
      const y = felder[i].y;
      const best = bestleistung(d);
      const rechts = best ? mit(T.best, best) : weiterBei(d) ? mit(T.level, weiterBei(d) + 1) : '';
      const unten = d === 'zuzweit' && HANDY ? T.am_handy : T[d].text;
      tafel.add([new Pixeltext(this, 12, y + 1, T[d].titel, FARBE.schrift), new Pixeltext(this, 12, y + 11, unten, FARBE.tafel)]);
      if (rechts) tafel.add(new Pixeltext(this, B - 12 - textbreite(rechts), y + 1, rechts, FARBE.warnung));
    });
  }

  private waehle(d: Durchgang): void {
    if (d === 'zuzweit') this.zeigePaar();
    else if (weiterBei(d)) this.frage(d);
    else starteSpiel(this, d, 0);
  }

  /** Es gibt einen angefangenen Durchgang. */
  private frage(d: Durchgang): void {
    this.liste(T[d].titel, 14, [
      [mit(T.weiter_ab, weiterBei(d) + 1), () => starteSpiel(this, d, weiterBei(d))],
      [T.von_vorn, () => starteSpiel(this, d, 0)],
      [T.zurueck, () => this.zeigeWahl(DURCHGAENGE.indexOf(d))],
    ]);
  }

  private zeigePaar(start = 0): void {
    const ab = weiterBei('zuzweit');
    const punkte: [string, () => void][] = [
      ...(ab ? [[mit(T.weiter_ab, ab + 1), () => starteSpiel(this, 'zuzweit', ab)] as [string, () => void]] : []),
      [ab ? T.von_vorn : T.los, () => starteSpiel(this, 'zuzweit', 0)],
      [T.tauschen, () => {
        tauscheSeiten();
        this.zeigePaar(this.auswahl.gewaehlt);
      }],
      [T.zurueck, () => this.zeigeWahl(2)],
    ];
    const tafel = this.liste(T.wer_wo, 53, punkte, start, 12);
    sitzordnung().forEach((wer, i) => {
      const mitte = i ? B * 0.73 : B * 0.27;
      const tasten = TOUCH ? (i ? T.touch_rechts : T.touch_links) : i ? T.tasten_rechts : T.tasten_links;
      const zeile = (y: number, text: string, farbe: number): void => void tafel.add(new Pixeltext(this, 0, y, text, farbe).zentriere(mitte));
      zeile(15, `${i ? T.rechts : T.links}: ${texte.figuren[wer]}`, FARBE.schrift);
      tasten.forEach((t, n) => zeile(25 + n * 9, t, FARBE.tafel));
    });
  }

  private liste(titel: string, ab: number, punkte: [string, () => void][], start = 0, zeile = 15): Holztafel {
    const tafel = this.neueTafel(ab + 6 + punkte.length * zeile);
    tafel.schreibe(4, titel, FARBE.tafel);
    const felder = punkte.map(([, tue], i) => ({ x: 22, y: ab + i * zeile, b: B - 44, h: zeile - 1, tue }));
    this.auswahl = new Auswahl(tafel, felder, punkte.at(-1)![1], start);
    punkte.forEach(([text], i) => tafel.schreibe(felder[i].y + Math.floor((zeile - 11) / 2), text));
    return tafel;
  }
}
