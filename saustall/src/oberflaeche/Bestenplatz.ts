import type * as Phaser from 'phaser';
import { Tastatur } from '../../../gemeinsam/eingabe/Tastatur';
import { Auswahl } from '../../../gemeinsam/oberflaeche/Auswahl';
import { FARBE } from '../../../gemeinsam/oberflaeche/farben';
import { Holztafel } from '../../../gemeinsam/oberflaeche/Holztafel';
import { LISTENZEILE, schreibeListe } from '../../../gemeinsam/oberflaeche/listenspalte';
import { Namenseingabe } from '../../../gemeinsam/oberflaeche/Namenseingabe';
import { ANSICHT } from '../ansicht';
import { steuerung } from '../eingabe';
import { benenneUm, letzterName, liste, merkeName, PLAETZE, type Wertung } from '../spielstand';
import { mit, texte } from '../texte';

const T = texte.listen;
/** So steht in der Liste, wer keinen Namen sagt. */
export const NAMENLOS = '???';

export const heftname = (wer: Wertung): string => (wer === 'miteinander' ? T.miteinander : texte.figuren[wer]);

export interface Platzierung {
  wertung: Wertung;
  /** Kennung und Name des Tags */
  id: string;
  tag: string;
  platz: number;
  punkte: number;
  weiter: () => void;
  /** Vor jeder neuen Tafel, damit ein doppelter Druck sie nicht gleich wegräumt */
  sperre: () => void;
}

/** Nach der Abrechnung, wenn es für die Liste gereicht hat: beim ersten Mal der Name, dann die Liste mit dem Platz. */
export class Bestenplatz {
  private tafel?: Holztafel;
  private auswahl?: Auswahl;
  private eingabe?: Namenseingabe;

  constructor(
    private readonly szene: Phaser.Scene,
    private readonly p: Platzierung,
  ) {
    if (letzterName(p.wertung)) this.zeigeListe();
    else this.frageNamen();
  }

  lies(s: typeof steuerung): void {
    if (this.eingabe) this.eingabe.lies(s);
    else this.auswahl?.lies(s);
  }

  /** Muss auch beim Verlassen der Szene laufen. */
  schliesse(): void {
    this.eingabe?.schliesse();
  }

  private neueTafel(breite: number, hoehe: number): Holztafel {
    this.tafel?.destroy();
    this.auswahl = undefined;
    this.tafel = new Holztafel(this.szene, breite, hoehe);
    return this.tafel;
  }

  private frageNamen(): void {
    const { wertung, id, platz, punkte, sperre } = this.p;
    const tafel = this.neueTafel(ANSICHT.listentafel.namenBreite, 104);
    tafel.schreibe(8, mit(wertung === 'miteinander' ? T.platz_zwei : T.platz, platz));
    tafel.schreibe(19, mit(T.punkte, punkte), FARBE.tafel);
    const art = { fertig: T.fertig, knopf: 50, tippen: (an: boolean) => (Tastatur.tippen = an) };
    this.eingabe = new Namenseingabe(tafel, 33, letzterName(wertung), art, (name) => {
      if (name) merkeName(wertung, name);
      benenneUm(wertung, id, platz, name || NAMENLOS);
      this.eingabe = undefined;
      steuerung.leere();
      sperre();
      // Erst nach dem laufenden Klick, sonst fällt die Tafel unter ihm weg.
      this.szene.time.delayedCall(0, () => this.zeigeListe());
    });
  }

  private zeigeListe(): void {
    const { wertung, id, tag, platz, weiter, sperre } = this.p;
    const b = ANSICHT.listentafel.breite;
    const listeY = 20;
    const wahlY = listeY + PLAETZE * LISTENZEILE + 4;
    const punkte: [string, () => void][] = [
      [T.weiter, weiter],
      [T.name, () => {
        sperre();
        this.frageNamen();
      }],
    ];
    const tafel = this.neueTafel(b, wahlY + punkte.length * 13 + 5);
    tafel.schreibe(6, `${tag}, ${heftname(wertung)}`, FARBE.tafel);
    schreibeListe(tafel, 17, listeY, b - 34, liste(wertung, id), { plaetze: PLAETZE, leer: T.leer }, platz);
    const felder = punkte.map(([, tue], i) => ({ x: 44, y: wahlY + i * 13, b: b - 88, h: 12, tue }));
    this.auswahl = new Auswahl(tafel, felder, weiter);
    punkte.forEach(([text], i) => tafel.schreibe(felder[i].y + 1, text));
  }
}
