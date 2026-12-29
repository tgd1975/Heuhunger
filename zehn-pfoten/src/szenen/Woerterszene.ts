import * as Phaser from 'phaser';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { BREITE } from '../../../gemeinsam/rahmen/spiel';
import { Pixeltext } from '../../../gemeinsam/schrift/Pixeltext';
import { geraeusch, klick, stoppeMusik } from '../../../gemeinsam/ton';
import werte from '../../daten/werte.json';
import { speichere, stand } from '../ablage';
import { Buehne } from '../darstellung/Buehne';
import { Haende } from '../darstellung/Haende';
import { Tastatur } from '../darstellung/Tastatur';
import { hoere } from '../eingabe/ohr';
import { Kopfzeile } from '../oberflaeche/Kopfzeile';
import { sekunden, t } from '../oberflaeche/texte';
import { Wortschild } from '../oberflaeche/Wortschild';
import { schliesseAb } from '../uebung/stand';
import { Woerter } from '../uebung/Woerter';
import { tempo, type Wortergebnis } from '../uebung/Wortfolge';
import { fortschritte, wortzeit } from '../uebung/wortzeiten';
import { gross } from '../uebung/zeichen';
import { hinweisZuFehler, tastenZu } from './hinweise';
import { zumErgebnis, zurLektion, type Lektionsdaten } from './wege';

/** Teil 2: Wörter aus den gelernten Buchstaben. Die zähesten kommen am Schluss noch einmal. */
export class Woerterszene extends Phaser.Scene {
  private nr = 1;
  private woerter!: Woerter;
  private buehne!: Buehne;
  private tastatur!: Tastatur;
  private haende?: Haende;
  private kopf!: Kopfzeile;
  private schild!: Wortschild;
  private oben!: Pixeltext;
  private unten!: Pixeltext;
  private letzterTreffer = 0;
  private danebenSeither = 0;
  /** Was zum letzten Wort dasteht. Es bleibt bis zum nächsten fertigen Wort. */
  private lob = ' ';

  constructor() {
    super('woerter');
  }

  init(daten: Lektionsdaten): void {
    this.nr = daten.nr;
    this.danebenSeither = 0;
    this.lob = ' ';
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
    this.kopf = new Kopfzeile(this, zurueck, t('teil_woerter'));
    this.oben = new Pixeltext(this, 0, 28, ' ', FARBE.schrift);
    this.unten = new Pixeltext(this, 0, 76, ' ', FARBE.schrift);
    this.schild = new Wortschild(this);
    this.letzterTreffer = performance.now();
    this.woerter = new Woerter(this.nr, stand.tasten, stand.woerter, Math.random, this.letzterTreffer);
    hoere(this, { zeichen: (z, fest) => this.tippe(z, fest), steuer: (s) => s === 'zurueck' && zurueck() });
    this.zeige();
  }

  override update(): void {
    const { soll } = this.woerter.zeile;
    const wartet = performance.now() - this.letzterTreffer > werte.woerter.hinweisMs || this.danebenSeither >= werte.woerter.fehlerBisHinweis;
    const zeigt = wartet && soll !== undefined;
    this.tastatur.zeigeHinweis(zeigt ? tastenZu(soll, this.woerter.genau) : []);
    this.haende?.zeige(zeigt ? soll : undefined, this.woerter.genau);
  }

  private tippe(z: string, feststell: boolean): void {
    const { zeile } = this.woerter;
    const { soll, anzeige } = zeile;
    const antwort = this.woerter.tippe(z, performance.now());
    if (antwort === 'egal') return;
    if (antwort === 'falsch') {
      this.danebenSeither += 1;
      this.tastatur.leuchte(z, 'falsch');
      this.buehne.schuettle();
      geraeusch('mutlos');
      this.melde(hinweisZuFehler(soll, z, feststell) ?? this.lob);
      return;
    }
    this.danebenSeither = 0;
    this.letzterTreffer = performance.now();
    this.tastatur.leuchte(z, 'gut');
    klick();
    if (antwort === 'fertig') {
      this.schild.flieg(anzeige);
      this.buehne.lobe();
      geraeusch('salat');
      this.meldeWort(this.woerter.letztes!);
      if (this.woerter.fertig) return this.fertig();
    } else this.melde(this.lob);
    this.zeige();
  }

  private zeige(): void {
    const { woerter } = this;
    const e = woerter.eintrag!;
    this.schild.zeige(woerter.zeile, e.folge);
    this.kopf.zeigeFortschritt(woerter.nr / woerter.anzahl);
    const vorhin = wortzeit(stand.woerter, e.text, woerter.genau);
    const text = woerter.istWiederholung && vorhin ? t('nochmal', { zeit: sekunden(vorhin.jetzt) })
      : e.heisst ? t('laut', { heisst: e.heisst })
      : e.nurFolge ? t('folge', { folge: gross(e.folge!) })
      : e.folge ? t('folge_wort')
      : t('wort');
    this.oben.setze(text).zentriere(BREITE / 2);
  }

  private meldeWort({ eintrag, ms, vorher }: Wortergebnis): void {
    const wort = eintrag.text;
    // Nur was besser geworden ist, wird verglichen. Langsamer sein darf man still und leise.
    if (eintrag.nurFolge) this.lob = ' ';
    else if (vorher && ms < vorher.erst) this.lob = t('wort_schneller', { wort, zeit: sekunden(ms), erst: sekunden(vorher.erst) });
    else if (eintrag.heisst) this.lob = t('wort_heisst', { wort, heisst: eintrag.heisst });
    else this.lob = t('wort_fertig', { wort, zeit: sekunden(ms) });
    this.melde(this.lob);
  }

  private melde(text: string): void {
    this.unten.setze(text).zentriere(BREITE / 2);
  }

  private fertig(): void {
    const geschafft = schliesseAb(stand, this.nr, 'woerter');
    speichere();
    geraeusch('fertig');
    this.kopf.zeigeFortschritt(1);
    const { zeichen, gleich, ms } = this.woerter.bilanz;
    const vergleiche = fortschritte(stand.woerter, this.woerter.woerter, this.woerter.genau, werte.ablauf.zeigtWoerter);
    this.time.delayedCall(700, () => zumErgebnis(this, { art: 'woerter', nr: this.nr, gleich, zeichen, tempo: tempo(zeichen, ms), vergleiche, geschafft }));
  }
}
