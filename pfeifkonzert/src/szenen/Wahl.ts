import * as Phaser from 'phaser';
import { Auswahl, type Punkt, type Richtung } from '../../../gemeinsam/oberflaeche/Auswahl';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel, maleHolz } from '../../../gemeinsam/oberflaeche/Holztafel';
import { imSpiel } from '../../../gemeinsam/rahmen/imSpiel';
import { klick } from '../../../gemeinsam/ton';
import ALLGEMEIN from '../../daten/texte/allgemein.json';
import { frischeSteuerung, menuesteuerung } from '../eingabe/menue';
import { musik } from '../klang';
import { frage, type Frage } from '../oberflaeche/Rueckfrage';
import { raeumeFuer } from '../raeume';
import { durch, letzte, loesche, loescheAlles, neueSaat, standVon } from '../spielstand';
import { neuerStand } from '../welt/stand';
import type { Wer } from '../welt/typen';
import { brich } from '../welt/zeilen';

/** Unter den Figuren des Titelbilds: je ein Brett mit drei Zeilen. Die Ecken unten gehören den Knöpfen am Rand. */
const KARTE = { y: 147, b: 126, h: 32, x: [33, 161] };
/** Mitte der Figuren im Titelbild */
const MITTE = [62, 254];
const FIGUREN: Wer[] = ['muffin', 'brownie'];

type Feld = Punkt & { spalte: number; reihe: number; text?: string };

/** Wen man spielt, und wo man weitermacht oder von vorn anfängt */
export class Wahl extends Phaser.Scene {
  private auswahl!: Auswahl;
  private rueckfrage?: Frage;

  constructor() {
    super('wahl');
  }

  create(): void {
    imSpiel(false);
    frischeSteuerung();
    musik.spiele('titel');
    this.rueckfrage = undefined;
    if (this.textures.exists('pk-titel')) this.add.image(0, 0, 'pk-titel').setOrigin(0);
    else this.cameras.main.setBackgroundColor('#3a2e48');

    const staende = FIGUREN.map(standVon);
    const fertig = durch();
    const tafel = new Holztafel(this, 320, 180);
    tafel.grund.clear();

    const felder: Feld[] = [];
    FIGUREN.forEach((wer, i) => {
      const x = KARTE.x[i];
      maleHolz(tafel.grund, x, KARTE.y, KARTE.b, KARTE.h);
      felder.push({ x, y: KARTE.y, b: KARTE.b, h: KARTE.h, spalte: i, reihe: 1, tue: () => this.spiele(wer) });
      // Auch die Figur selbst lässt sich antippen.
      this.add
        .zone(MITTE[i] - 34, 34, 68, 96)
        .setOrigin(0)
        .setInteractive({ cursor: 'pointer' })
        .on('pointerup', () => {
          if (this.rueckfrage) return;
          klick();
          this.spiele(wer);
        });
      if (staende[i]) {
        const bx = i ? 248 : 4;
        maleHolz(tafel.grund, bx, 134, 68, 14);
        felder.push({ x: bx, y: 134, b: 68, h: 14, spalte: i, reihe: 0, text: ALLGEMEIN.menue.von_vorn, tue: () => this.fragVonVorn(wer) });
      }
    });
    const mitteBrett = (y: number, b: number, text: string, reihe: number, tue: () => void): void => {
      const x = 160 - b / 2;
      maleHolz(tafel.grund, x, y, b, 14);
      felder.push({ x, y, b, h: 14, spalte: 0, reihe, text, tue });
    };
    if (fertig.length === 2 && raeumeFuer('muffin').mai) mitteBrett(118, 60, ALLGEMEIN.menue.mai, -1, () => this.imMai());
    if (staende.some(Boolean)) mitteBrett(134, 108, ALLGEMEIN.menue.alles, 0, () => this.fragAlles());

    const start = Math.max(0, felder.findIndex((p) => p.reihe === 1 && FIGUREN[p.spalte] === letzte()));
    this.auswahl = new Auswahl(tafel, felder, () => this.scene.start('titel'), start, { nachbar: (nr, r) => nachbar(felder, nr, r) });
    for (const p of felder) if (p.text) tafel.schreibe(p.y + 3, p.text).zentriere(p.x + p.b / 2);

    FIGUREN.forEach((wer, i) => {
      const mitte = KARTE.x[i] + KARTE.b / 2;
      const schreibe = (y: number, text: string, farbe: number = FARBE.schrift) => tafel.schreibe(y, text, farbe).zentriere(mitte);
      ALLGEMEIN.menue.wahl[wer].forEach((zeile, z) => schreibe(KARTE.y + 2 + z * 9, zeile));
      const stand = staende[i];
      if (stand) {
        const raeume = raeumeFuer(wer);
        schreibe(KARTE.y + 22, ALLGEMEIN.menue.weiter_in.replace('{raum}', (raeume[stand.raum] ?? raeume.kueche).name), FARBE.tafel);
      }
      const andere = FIGUREN[1 - i];
      if (fertig.includes(andere) && !fertig.includes(wer)) {
        const zeilen = brich(ALLGEMEIN.menue.inzwischen[wer], 22);
        // Am Bauch der Figur: Titel und Gesicht bleiben frei.
        maleHolz(tafel.grund, MITTE[i] - 58, 102, 116, zeilen.length * 9 + 6);
        zeilen.forEach((zeile, z) => tafel.schreibe(105 + z * 9, zeile).zentriere(MITTE[i]));
      }
    });
  }

  private spiele(wer: Wer): void {
    this.scene.start('spiel', { wer, stand: standVon(wer) ?? neuerStand(neueSaat()) });
  }

  private imMai(): void {
    // Ein leerer Stand: IM MAI hängt an keinem Fortschritt und rührt keinen an.
    this.scene.start('spiel', { wer: letzte() ?? 'muffin', stand: { ...neuerStand(neueSaat()), raum: 'mai' } });
  }

  private fragVonVorn(wer: Wer): void {
    this.rueckfrage = frage(this, ALLGEMEIN.menue.frage[wer], ALLGEMEIN.menue.frage.ja, {
      ja: () => {
        loesche(wer);
        this.scene.restart();
      },
      nein: () => (this.rueckfrage = undefined),
    });
  }

  private fragAlles(): void {
    this.rueckfrage = frage(this, ALLGEMEIN.menue.frage.alles, ALLGEMEIN.menue.frage.ja_alles, {
      ja: () => {
        loescheAlles();
        this.scene.restart();
      },
      nein: () => (this.rueckfrage = undefined),
    });
  }

  override update(): void {
    const s = menuesteuerung();
    s.lies();
    (this.rueckfrage?.auswahl ?? this.auswahl).lies(s);
  }
}

/** Zwei Spalten für die Figuren, die Mitte ist mit hinauf erreichbar. */
function nachbar(felder: Feld[], nr: number, richtung: Richtung): number {
  const p = felder[nr];
  if (richtung === 'links' || richtung === 'rechts') {
    const spalte = richtung === 'links' ? 0 : 1;
    const ziel = felder.findIndex((q) => q.reihe === p.reihe && q.spalte === spalte);
    return ziel < 0 ? nr : ziel;
  }
  // Hinauf und hinunter der Reihe nach, am liebsten in der eigenen Spalte.
  const kandidaten = felder
    .map((q, i) => ({ reihe: q.reihe, spalte: q.spalte, i }))
    .filter((q) => (richtung === 'runter' ? q.reihe > p.reihe : q.reihe < p.reihe))
    .sort((a, b) => Math.abs(a.reihe - p.reihe) - Math.abs(b.reihe - p.reihe) || Math.abs(a.spalte - p.spalte) - Math.abs(b.spalte - p.spalte));
  return kandidaten[0]?.i ?? nr;
}
