import werte from '../../daten/werte.json';
import { laute, lektion, tippbar, woerter, zaehltGross, zeichenBis } from './lektionen';
import { wortgewicht, type Tastenwerte } from './tastenwerte';
import { Wortfolge, type Eintrag } from './Wortfolge';
import { wortzeit, type Wortzeiten } from './wortzeiten';
import { klein } from './zeichen';
import { zieheMehrere, type Zufall } from './zufall';

const W = werte.woerter;

/** Alles, was in dieser Lektion getippt werden kann, Laute zuerst. */
export function vorrat(nr: number): Eintrag[] {
  return [...laute(nr).map((l) => ({ text: l.laut, heisst: l.heisst })), ...woerter(nr).map((text) => ({ text }))];
}

/** Buchstabenfolgen zum Aufwärmen, jeweils mit einem Wort, in dem sie steckt. */
export function folgenblock(nr: number, tasten: Tastenwerte, zufall: Zufall): Eintrag[] {
  const folgen = zieheMehrere(lektion(nr).folgen, W.folgenJeUebung, (f) => wortgewicht(f, tasten), zufall);
  const benutzt = new Set<string>();
  const dazwischen = tippbar(' ', zeichenBis(nr)) ? ' ' : '';
  return folgen.flatMap((folge) => {
    const passend = woerter(nr).filter((w) => klein(w).includes(folge) && !w.includes(' ') && !benutzt.has(w));
    const dazu = zieheMehrere(passend, W.woerterJeFolge, (w) => wortgewicht(w, tasten), zufall);
    for (const w of dazu) benutzt.add(w);
    return [
      { text: Array(W.folgeMal).fill(folge).join(dazwischen), folge, nurFolge: true },
      ...dazu.map((text) => ({ text, folge })),
    ];
  });
}

/** Wählt Einträge, bevorzugt mit neuen und schwachen Tasten. */
export function waehleEintraege(nr: number, anzahl: number, tasten: Tastenwerte, zufall: Zufall, ohne: readonly string[] = []): Eintrag[] {
  const neu = lektion(nr).neu;
  const gewicht = (e: Eintrag): number => wortgewicht(e.text, tasten) + (neu.some((z) => klein(e.text).includes(z)) ? W.bonusNeu : 0);
  return zieheMehrere(vorrat(nr).filter((e) => !ohne.includes(e.text)), anzahl, gewicht, zufall);
}

/** Folgen, dann Wörter, zum Schluss die zähesten davon noch einmal: So sieht man, dass es schneller geht. */
export class Woerter extends Wortfolge {
  private readonly wiederholAb: number;
  private wiederholt = false;

  constructor(
    nr: number,
    tasten: Tastenwerte,
    private readonly wortzeiten: Wortzeiten,
    zufall: Zufall,
    jetzt: number,
  ) {
    const folgen = folgenblock(nr, tasten, zufall);
    const liste = [...folgen, ...waehleEintraege(nr, W.anzahl, tasten, zufall, folgen.map((f) => f.text))];
    super(liste, zaehltGross(nr), tasten, wortzeiten, jetzt);
    this.wiederholAb = liste.length;
  }

  get anzahl(): number {
    return this.wiederholAb + W.wiederholt;
  }

  /** Ist das Wort heute schon einmal dran gewesen? */
  get istWiederholung(): boolean {
    return this.nr >= this.wiederholAb;
  }

  protected override beiFertig(): void {
    if (this.wiederholt || this.nr < this.wiederholAb) return;
    this.wiederholt = true;
    const jeZeichen = (e: Eintrag): number => (wortzeit(this.wortzeiten, e.text, this.genau)?.jetzt ?? 0) / e.text.length;
    const zaehe = this.eintraege.filter((e) => !e.nurFolge).sort((a, b) => jeZeichen(b) - jeZeichen(a));
    this.eintraege.push(...zaehe.slice(0, W.wiederholt));
  }
}
