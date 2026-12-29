import * as Phaser from 'phaser';
import ansicht from '../../daten/ansicht.json';
import farben from '../../daten/farben.json';
import sprueche from '../../daten/sprueche.json';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { geraeusch, starteMusik } from '../../../gemeinsam/ton';
import { stelleKulisseAuf } from '../darstellung/Kulisse';
import { maleTaste, Tastaturbild, type Anstrich } from '../darstellung/Tastaturbild';
import { Zaungaeste } from '../darstellung/Zaungaeste';
import { ladeBilder } from '../grafik';
import { Auswahl } from '../oberflaeche/Auswahl';
import type { Ergebnis, Note } from '../regeln/auswertung';
import { Satz } from '../regeln/Satz';
import { lobart, waehleSpruch } from '../regeln/spruch';
import { bestleistung, gewaehlterSatz, willLeertaste } from '../spielstand';
import { mit, texte } from '../texte';

const T = texte.ergebnis;
const B = 292;
const H = 132;
const TAFEL_Y = 40;
const BILD_X = 158;
const LISTE_X = 186;
const KNOPF = { b: 100, h: 15 };
const PUNKTE: Record<Note, number> = { flott: 3, gehtso: 2, ueben: 1, offen: 0 };

function anstrich(n: Note): Anstrich {
  return { farbe: Number(farben.noten[n]), punkte: PUNKTE[n] };
}

interface Rundenende {
  stufe: string;
  ergebnis: Ergebnis;
  rekord: boolean;
  /** Es gab schon einen Rekord, und der ist gefallen. */
  uebertroffen: boolean;
}

/** Nach der Runde: Punkte, Zahlen, Tastatur mit Noten und ein trockener Satz. */
export class Ergebnistafel extends Phaser.Scene {
  private daten!: Rundenende;
  private satz!: Satz;
  private gaeste!: Zaungaeste;
  private tafel!: Holztafel;

  constructor() {
    super('ergebnis');
  }

  init(daten: Rundenende): void {
    this.daten = daten;
    this.satz = new Satz(gewaehlterSatz(), willLeertaste());
  }

  preload(): void {
    ladeBilder(this);
  }

  create(): void {
    starteMusik('gehege');
    stelleKulisseAuf(this, this.satz);
    const { ergebnis: e, rekord, uebertroffen } = this.daten;
    this.gaeste = new Zaungaeste(this, TAFEL_Y + 1, { muffin: 60, brownie: 260 }, { froh: e.treffer > 0 });
    this.tafel = new Holztafel(this, B, H);
    this.tafel.setY(TAFEL_Y);
    this.schreibePunkte(e, rekord);
    this.zeigeTasten(e);
    this.tafel.schreibe(101, waehleSpruch(sprueche, lobart(e, uebertroffen), Math.random), FARBE.schrift);
    if (rekord) geraeusch('treffen');
    // Wer noch wild auf den Tasten ist, soll nicht gleich wegklicken.
    this.time.delayedCall(ansicht.sperreMs, () => this.zeigeKnoepfe());
  }

  update(_zeit: number, ms: number): void {
    this.gaeste.aktualisiere(ms);
  }

  private schreibePunkte(e: Ergebnis, rekord: boolean): void {
    const { tafel } = this;
    const zahl = new Pixeltext(this, 14, 10, String(e.punkte), FARBE.schrift).setScale(4);
    tafel.add([zahl, new Pixeltext(this, 14 + zahl.breite * 4 + 6, 31, T.punkte, FARBE.tafel)]);
    const best = rekord ? T.neue_best : mit(T.best, bestleistung(this.satz.kennung(this.daten.stufe)));
    tafel.add(new Pixeltext(this, 14, 43, best, rekord ? FARBE.warnung : FARBE.tafel));
    const ms = e.mittelMs;
    const zeilen = [
      [T.quote, mit(T.prozent, Math.round(e.quote * 100))],
      [T.reaktion, ms === undefined ? '-' : mit(T.sekunden, (ms / 1000).toFixed(2).replace('.', ','))],
      [T.serie, String(e.laengsteSerie)],
    ];
    zeilen.forEach(([name, wert], i) => {
      const y = 59 + i * 11;
      tafel.add([new Pixeltext(this, 14, y, name, FARBE.tafel), new Pixeltext(this, 84, y, wert, FARBE.schrift)]);
    });
  }

  private zeigeTasten(e: Ergebnis): void {
    const { tafel } = this;
    tafel.add(new Tastaturbild(this, BILD_X, 8, this.satz, (t) => anstrich(e.noten[t])));
    const g = this.add.graphics();
    tafel.add(g);
    (['flott', 'gehtso', 'ueben'] as const).forEach((n, i) => {
      const y = 65 + i * 12;
      maleTaste(g, LISTE_X, y, 14, 11, anstrich(n));
      tafel.add(new Pixeltext(this, LISTE_X + 20, y + 2, texte.noten[n], FARBE.schrift));
    });
  }

  private zeigeKnoepfe(): void {
    const { stufe } = this.daten;
    const y = H - KNOPF.h - 5;
    const mitte = B / 2;
    const insMenue = (): void => void this.scene.start('menue', { stufe: this.daten.stufe });
    new Auswahl(
      this.tafel,
      [
        { x: mitte - KNOPF.b - 6, y, ...KNOPF, tue: () => void this.scene.start('runde', { stufe }) },
        { x: mitte + 6, y, ...KNOPF, tue: insMenue },
      ],
      { raus: insMenue, ohneLeertaste: true },
    );
    this.tafel.schreibe(y + 4, T.nochmal).zentriere(mitte - 6 - KNOPF.b / 2);
    this.tafel.schreibe(y + 4, T.menue).zentriere(mitte + 6 + KNOPF.b / 2);
  }
}
