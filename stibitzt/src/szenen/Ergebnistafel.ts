import * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import farben from '../../daten/farben.json';
import sprueche from '../../daten/sprueche.json';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { geraeusch, starteMusik } from '../../../gemeinsam/ton';
import { Tisch } from '../darstellung/Tisch';
import { ladeBilder } from '../grafik';
import { Auswahl } from '../oberflaeche/Auswahl';
import type { Ergebnis, Note, Wertart } from '../regeln/auswertung';
import { lobart, waehleSpruch } from '../regeln/spruch';
import { WERTE as ARTEN } from '../regeln/werte';
import { bestleistung } from '../spielstand';
import { mit, texte } from '../texte';

const T = texte.ergebnis;
const B = 304;
const H = 132;
const TAFEL_Y = 42;
const WERTE = { x: 128, y: 13, zeile: 21 };
const KNOPF = { b: 100, h: 15 };
const FUELLUNG: Record<Note, number> = { flott: 3, gehtso: 2, ueben: 1 };

interface Rundenende {
  ergebnis: Ergebnis;
  rekord: boolean;
}

/** Nach der Runde: Punkte, die drei Werte mit Noten und ein trockener Satz. */
export class Ergebnistafel extends Phaser.Scene {
  private daten!: Rundenende;
  private tisch!: Tisch;
  private tafel!: Holztafel;

  constructor() {
    super('ergebnis');
  }

  init(daten: Rundenende): void {
    this.daten = daten;
  }

  preload(): void {
    ladeBilder(this);
  }

  create(): void {
    starteMusik('gehege');
    this.tisch = new Tisch(this);
    const { ergebnis: e, rekord } = this.daten;
    const froh = e.stuecke > 0;
    new Figur(this, 'muffin', 60, TAFEL_Y + 1).pose(froh ? 'fressen' : 'stehen');
    new Figur(this, 'brownie', 260, TAFEL_Y + 1).setFlipX(true).pose(froh ? 'rund' : 'maennchen');
    this.tafel = new Holztafel(this, B, H).setY(TAFEL_Y);
    this.schreibePunkte(e, rekord);
    this.schreibeWerte(e);
    const { nurBei, ...alle } = sprueche;
    const eigene = (nurBei as Partial<Record<string, Partial<typeof alle>>>)[e.griff];
    this.tafel.schreibe(97, waehleSpruch({ ...alle, ...eigene }, lobart(e, rekord), Math.random));
    if (rekord) geraeusch('treffen');
    // Wer noch beim Klicken ist, soll nicht gleich wegklicken.
    this.time.delayedCall(ansicht.sperreMs, () => this.zeigeKnoepfe());
  }

  update(): void {
    this.tisch.aktualisiere();
  }

  private schreibePunkte(e: Ergebnis, rekord: boolean): void {
    const { tafel } = this;
    const { stueck } = texte.griffe[e.griff];
    tafel.add(new Pixeltext(this, 12, 11, String(e.punkte), FARBE.schrift).setScale(3));
    tafel.add(new Pixeltext(this, 12, 38, rekord ? T.neue_best : mit(T.best, bestleistung(e.griff)), rekord ? FARBE.warnung : FARBE.tafel));
    const moeglich: Record<string, [string, number]> = {
      geklirrt: [T.geklirrt, e.geklirrt],
      gefiept: [T.gefiept, e.gefiept],
      serie: [T.serie, e.laengsteSerie],
    };
    const zeilen: [string, number][] = [[stueck, e.stuecke], ...ARTEN[e.griff].zeilen.map((z) => moeglich[z])];
    zeilen.forEach(([name, wert], i) => {
      const y = 53 + i * (zeilen.length > 3 ? 10 : 11);
      tafel.add([new Pixeltext(this, 12, y, name, FARBE.tafel), new Pixeltext(this, 74, y, String(wert), FARBE.schrift)]);
    });
  }

  private schreibeWerte(e: Ergebnis): void {
    const { x, y, zeile } = WERTE;
    const prozent = (w: number): string => mit(T.prozent, Math.round(w * 100));
    const werte: [Wertart, string][] = [
      ['treffer', prozent(e.quote)],
      ['tempo', e.mittelMs === undefined ? '-' : mit(T.sekunden, (e.mittelMs / 1000).toFixed(1).replace('.', ','))],
      ['ruhe', e.ruhe === undefined ? '-' : prozent(e.ruhe)],
    ];
    const g = this.add.graphics();
    this.tafel.add(g);
    werte.forEach(([art, wert], i) => {
      const oben = y + i * zeile;
      this.tafel.add([new Pixeltext(this, x, oben, T[art], FARBE.tafel), new Pixeltext(this, x + 74, oben, wert, FARBE.schrift)]);
      const note = e.noten?.[art];
      if (!note) return;
      this.tafel.add(new Pixeltext(this, x + 114, oben, texte.noten[note], FARBE.schrift));
      for (let k = 0; k < 3; k++) {
        g.fillStyle(FARBE.schrift).fillRect(x + k * 24, oben + 9, 22, 6);
        g.fillStyle(k < FUELLUNG[note] ? Number(farben.noten[note]) : FARBE.holzHell).fillRect(x + k * 24 + 1, oben + 10, 20, 4);
      }
    });
  }

  private zeigeKnoepfe(): void {
    const { griff } = this.daten.ergebnis;
    const y = H - KNOPF.h - 5;
    const mitte = B / 2;
    const insMenue = (): void => void this.scene.start('menue', { griff });
    new Auswahl(
      this.tafel,
      [
        { x: mitte - KNOPF.b - 6, y, ...KNOPF, tue: () => void this.scene.start('runde', { griff }) },
        { x: mitte + 6, y, ...KNOPF, tue: insMenue },
      ],
      { raus: insMenue },
    );
    this.tafel.schreibe(y + 4, T.nochmal).zentriere(mitte - 6 - KNOPF.b / 2);
    this.tafel.schreibe(y + 4, T.menue).zentriere(mitte + 6 + KNOPF.b / 2);
  }
}
