import * as Phaser from 'phaser';
import { Auswahl } from '../../../gemeinsam/oberflaeche/Auswahl';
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
import { bretter, FIGUREN, KARTE, nachbar, type Brett } from './bretter';

/** Mitte der Figuren im Titelbild */
const MITTE = [62, 254];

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

    const liste = bretter(staende.map(Boolean), fertig, raeumeFuer('muffin').mai !== undefined);
    const felder = liste.map((brett) => {
      maleHolz(tafel.grund, brett.x, brett.y, brett.b, brett.h);
      return { ...brett, tue: () => this.tue(brett) };
    });
    FIGUREN.forEach((wer, i) => {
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
    });

    const start = Math.max(0, liste.findIndex((p) => p.art === 'karte' && p.wer === letzte()));
    this.auswahl = new Auswahl(tafel, felder, () => this.scene.start('titel'), start, { nachbar: (nr, r) => nachbar(liste, nr, r) });
    for (const p of liste) if (p.art !== 'karte') tafel.schreibe(p.y + 3, ALLGEMEIN.menue[p.art]).zentriere(p.x + p.b / 2);

    FIGUREN.forEach((wer, i) => {
      const mitte = KARTE.x[i] + KARTE.b / 2;
      const schreibe = (y: number, text: string, farbe: number = FARBE.schrift) => tafel.schreibe(y, text, farbe).zentriere(mitte);
      ALLGEMEIN.menue.wahl[wer].forEach((zeile, z) => schreibe(KARTE.y + 2 + z * 9, zeile));
      const stand = staende[i];
      if (stand) {
        const raeume = raeumeFuer(wer);
        schreibe(KARTE.y + 22, ALLGEMEIN.menue.weiter_in.replace('{raum}', (raeume[stand.raum] ?? raeume.kueche).name), FARBE.tafel);
      } else schreibe(KARTE.y + 22, ALLGEMEIN.menue.neu_mit[wer], FARBE.tafel);
      const andere = FIGUREN[1 - i];
      if (fertig.includes(andere) && !fertig.includes(wer)) {
        const zeilen = brich(ALLGEMEIN.menue.inzwischen[wer], 22);
        // Am Bauch der Figur: Titel und Gesicht bleiben frei.
        maleHolz(tafel.grund, MITTE[i] - 58, 102, 116, zeilen.length * 9 + 6);
        zeilen.forEach((zeile, z) => tafel.schreibe(105 + z * 9, zeile).zentriere(MITTE[i]));
      }
    });
  }

  private tue(brett: Brett): void {
    if (brett.art === 'karte') this.spiele(brett.wer!);
    else if (brett.art === 'von_vorn') this.fragVonVorn(brett.wer!);
    else if (brett.art === 'alles') this.fragAlles();
    else this.imMai();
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
