import * as Phaser from 'phaser';
import { Tastatur } from '../../../gemeinsam/eingabe/Tastatur';
import type { Wer } from '../../../gemeinsam/figuren/wer';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { klick } from '../../../gemeinsam/ton';
import { Badegast } from '../darstellung/Badegast';
import { beruehrung, steuerung } from '../eingabe';
import { LEVEL } from '../leveldaten';
import { Auswahl } from '../../../gemeinsam/oberflaeche/Auswahl';
import { schreibeListe } from '../../../gemeinsam/oberflaeche/listenspalte';
import { Namenseingabe } from '../../../gemeinsam/oberflaeche/Namenseingabe';
import { benenneUm, letzterName, liste, merkeEintrag, merkeName, platz, PLAETZE } from '../spielstand';
import { mit, texte } from '../texte';
import { imSpiel } from './rahmen';
import { Vorhang } from './Vorhang';
import { starteSpiel, zurKarte, type Ergebnisdaten } from './wege';

const T = texte.ergebnis;
const B = 184;
const NAMENLOS = '???';
/** Wer nichts drückt, kommt von selbst weiter. */
const VON_SELBST_MS = 9000;

/** Nach jedem Level: Punkte, Bestenliste und weiter. Nach dem Namen wird nur beim ersten Mal gefragt. */
export class Ergebnis extends Phaser.Scene {
  private daten!: Ergebnisdaten;
  private tafel?: Holztafel;
  private auswahl?: Auswahl;
  private eingabe?: Namenseingabe;
  private gaeste: Badegast[] = [];
  private uhr = 0;
  private platz = 0;
  private geht = false;

  constructor() {
    super('ergebnis');
  }

  create(daten: Ergebnisdaten): void {
    this.daten = daten;
    this.tafel = this.auswahl = this.eingabe = undefined;
    this.geht = false;
    imSpiel(false);
    beruehrung.zeige([]);
    this.add.image(0, 0, `hatschi-bad-${LEVEL[daten.level].bad}`).setOrigin(0);
    const wer: Wer[] = daten.durchgang === 'zuzweit' ? ['muffin', 'brownie'] : [daten.durchgang];
    this.gaeste = wer.map((w) => new Badegast(this, w, w === 'muffin' ? 34 : 286, 176, w === 'muffin' ? 1 : -1));
    this.platz = platz(daten.durchgang, this.id, daten.punkte);
    if (this.platz) merkeEintrag(daten.durchgang, this.id, { name: letzterName(daten.durchgang) || NAMENLOS, punkte: daten.punkte });
    steuerung.leere();
    if (this.platz && !letzterName(daten.durchgang)) this.frageNamen();
    else this.zeigeTafel();
    this.events.once('shutdown', () => this.eingabe?.schliesse());
  }

  update(_zeit: number, ms: number): void {
    steuerung.lies();
    this.gaeste.forEach((g) => g.zeichne(ms));
    if (this.geht) return;
    if (this.eingabe) return this.eingabe.lies(steuerung);
    this.auswahl?.lies(steuerung);
    if (this.auswahl && (this.uhr += ms) > VON_SELBST_MS) this.weiter();
  }

  private get id(): string {
    return LEVEL[this.daten.level].id;
  }

  private frageNamen(): void {
    this.tafel?.destroy();
    this.auswahl = undefined;
    const tafel = new Holztafel(this, 204, 104);
    this.tafel = tafel;
    const { durchgang } = this.daten;
    tafel.schreibe(8, mit(durchgang === 'zuzweit' ? T.platz_zwei : T.platz, this.platz));
    tafel.schreibe(19, mit(T.punkte, this.daten.punkte), FARBE.tafel);
    const art = { fertig: T.fertig, knopf: 50, tippen: (an: boolean) => (Tastatur.tippen = an) };
    this.eingabe = new Namenseingabe(tafel, 33, letzterName(durchgang), art, (name) => {
      klick();
      if (name) merkeName(durchgang, name);
      benenneUm(durchgang, this.id, this.platz, name || NAMENLOS);
      this.eingabe = undefined;
      steuerung.leere();
      // Erst nach dem laufenden Klick, sonst wählt derselbe Klick auf der nächsten Tafel etwas aus.
      this.time.delayedCall(0, () => this.zeigeTafel());
    });
  }

  private zeigeTafel(): void {
    this.tafel?.destroy();
    this.uhr = 0;
    const { durchgang, level, punkte, davonHeu, summe } = this.daten;
    const punkteliste: [string, () => void][] = [
      [level + 1 < LEVEL.length ? T.weiter : T.schluss, () => this.weiter()],
      [T.karte, () => this.verlasse(() => zurKarte(this, durchgang, level + 1))],
      ...(this.platz ? [[T.name, () => this.frageNamen()] as [string, () => void]] : []),
    ];
    const listeY = 38;
    const wahlY = listeY + 54;
    const tafel = new Holztafel(this, B, wahlY + punkteliste.length * 13 + 5);
    this.tafel = tafel;
    tafel.schreibe(6, mit(T.geschafft, level + 1), FARBE.tafel);
    tafel.schreibe(16, davonHeu ? `${mit(T.punkte, punkte)}, ${mit(T.davon_heu, davonHeu)}` : mit(T.punkte, punkte));
    tafel.schreibe(26, mit(T.summe, summe), FARBE.tafel);
    schreibeListe(tafel, 34, listeY, B - 68, liste(durchgang, this.id), { plaetze: PLAETZE, leer: texte.listen.leer }, this.platz);
    const felder = punkteliste.map(([, tue], i) => ({ x: 44, y: wahlY + i * 13, b: B - 88, h: 12, tue }));
    this.auswahl = new Auswahl(tafel, felder, punkteliste[1][1]);
    punkteliste.forEach(([text], i) => tafel.schreibe(felder[i].y + 1, text));
  }

  private weiter(): void {
    const { durchgang, level, lauf } = this.daten;
    if (level + 1 < LEVEL.length) this.verlasse(() => starteSpiel(this, durchgang, level + 1, lauf));
    else this.verlasse(() => Vorhang.wechsle(this, () => this.scene.start('abspann', { durchgang, summe: this.daten.summe })));
  }

  private verlasse(tue: () => void): void {
    this.geht = true;
    tue();
  }
}
