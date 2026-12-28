import * as Phaser from 'phaser';
import farben from '../../daten/farben.json';
import griffe from '../../daten/griffe.json';
import menue from '../../daten/menue.json';
import { Figur } from '../../../gemeinsam/figuren/Figur';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel, maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { zurAuswahl } from '../../../gemeinsam/rahmen/wege';
import { starteMusik } from '../../../gemeinsam/ton';
import { Tisch } from '../darstellung/Tisch';
import { ladeBilder } from '../grafik';
import { Auswahl } from '../oberflaeche/Auswahl';
import { type Feld, nachbar, plane, type Plan, type Richtung } from '../oberflaeche/menueplan';
import type { Griffart, Rundenart } from '../regeln/typen';
import { bestleistung, letzteNote } from '../spielstand';
import { mit, texte } from '../texte';

const M = menue.masse;
/** Die Spielarten und der große Coup mit allen durcheinander */
const ARTEN: Rundenart[] = [...(griffe as Griffart[]), 'coup'];
/** Die zwei sitzen oben an den Ecken des Bretts */
const ECKE = 40;
const RICHTUNGEN = menue.richtungen as Record<string, Richtung>;

/** Titel und die Spielarten mit Bestleistung und der Note vom letzten Mal. */
export class Menue extends Phaser.Scene {
  private tisch!: Tisch;

  constructor() {
    super('menue');
  }

  preload(): void {
    ladeBilder(this);
  }

  create(daten: { griff?: Rundenart }): void {
    starteMusik('gehege');
    this.tisch = new Tisch(this);
    this.add.image(160, 5, 'stibitzt-titel').setOrigin(0.5, 0);
    const plan = plane(ARTEN);
    new Figur(this, 'muffin', M.x + ECKE, plan.y + 1);
    new Figur(this, 'brownie', M.x + M.breite - ECKE, plan.y + 1).setFlipX(true).pose('maennchen');
    const tafel = new Holztafel(this, M.breite, plan.hoehe).setPosition(M.x, plan.y);
    const felder = plan.felder.map((f) => ({ ...f, griff: f.kennung as Rundenart }));
    new Auswahl(
      tafel,
      felder.map((f) => ({ ...f, tue: () => void this.scene.start('runde', { griff: f.griff }) })),
      {
        start: Math.max(0, felder.findIndex((f) => f.griff === daten.griff)),
        raus: zurAuswahl,
        nachbar: (nr, taste) => (taste in RICHTUNGEN ? nachbar(plan, nr, RICHTUNGEN[taste]) : undefined),
      },
    );
    this.trenne(tafel, plan);
    for (const feld of felder) this.schreibeGriff(tafel, feld);
    const hinweis = new Pixeltext(this, 0, 166, texte.hinweis, FARBE.schrift).zentriere(160).setDepth(1);
    maleHolz(this.add.graphics(), hinweis.x - 6, 163, hinweis.breite + 12, 14);
  }

  update(): void {
    this.tisch.aktualisiere();
  }

  /** Striche zwischen den Spalten und über dem breiten Eintrag. */
  private trenne(tafel: Holztafel, { felder, hoehe }: Plan): void {
    const g = this.add.graphics().fillStyle(FARBE.holzDunkel);
    const breit = felder.find((f) => f.spalte < 0);
    const oben = breit ? breit.y - M.trenner : hoehe - M.rand;
    g.fillRect(M.breite / 2, M.rand, 1, oben - M.rand);
    if (breit) g.fillRect(M.rand, oben, M.breite - 2 * M.rand, 1);
    tafel.add(g);
  }

  private schreibeGriff(tafel: Holztafel, { griff, spalte, x, y, b }: Feld & { griff: Rundenart }): void {
    const { name, text } = texte.griffe[griff];
    // In den schmalen Spalten ginge sich die Note neben dem Text nicht aus, dort steht sie eine Zeile tiefer.
    const zeile = spalte < 0 ? menue.zeilen.breit : menue.zeilen.spalte;
    const best = bestleistung(griff);
    const note = letzteNote(griff);
    const links = x + 6;
    const rechts = (dy: number, inhalt: string, farbe: number): Pixeltext => {
      const t = new Pixeltext(this, 0, y + dy, inhalt, farbe);
      return t.setX(x + b - 6 - t.breite);
    };
    tafel.add([new Pixeltext(this, links, y + zeile.name, name, FARBE.schrift), new Pixeltext(this, links, y + zeile.text, text, FARBE.tafel)]);
    tafel.add(rechts(zeile.name, best ? mit(texte.best, best) : texte.noch_nichts, best ? FARBE.schrift : FARBE.gesperrt));
    if (!note) return;
    const wort = rechts(zeile.note, texte.noten[note], FARBE.tafel);
    const punkt = this.add.graphics().fillStyle(FARBE.schrift).fillRect(wort.x - 11, y + zeile.note, 7, 7);
    punkt.fillStyle(Number(farben.noten[note])).fillRect(wort.x - 10, y + zeile.note + 1, 5, 5);
    tafel.add([wort, punkt]);
  }
}
