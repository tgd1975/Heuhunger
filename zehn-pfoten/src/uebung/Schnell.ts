import schnellwoerter from '../../daten/schnellwoerter.json';
import werte from '../../daten/werte.json';
import { tippbar, zaehltGross, zeichenBis } from './lektionen';
import type { Tastenwerte } from './tastenwerte';
import { Wortfolge } from './Wortfolge';
import { wortzeit, type Wortzeiten } from './wortzeiten';
import { zieheMehrere, type Zufall } from './zufall';

const W = werte.schnell;

/** Die beliebten Wörter, die mit den Tasten bis zu dieser Lektion gehen. */
export function beliebte(nr: number): string[] {
  const zeichen = zeichenBis(nr);
  return schnellwoerter.filter((w) => tippbar(w, zeichen));
}

/** Beliebte Wörter gegen die eigene Bestzeit. Schon bekannte kommen wieder, damit es etwas zu schlagen gibt. */
export class Schnell extends Wortfolge {
  rekorde = 0;

  constructor(geschafftBis: number, tasten: Tastenwerte, zeiten: Wortzeiten, zufall: Zufall, jetzt: number) {
    const genau = zaehltGross(geschafftBis);
    const alle = beliebte(geschafftBis);
    const bekannt = alle.filter((w) => wortzeit(zeiten, w, genau));
    const erst = zieheMehrere(bekannt, W.bekannte, () => 1, zufall);
    const dazu = zieheMehrere(alle.filter((w) => !erst.includes(w)), W.anzahl - erst.length, () => 1, zufall);
    const gemischt = zieheMehrere([...erst, ...dazu], W.anzahl, () => 1, zufall);
    super(gemischt.map((text) => ({ text })), genau, tasten, zeiten, jetzt);
  }

  protected override beiFertig(): void {
    if (this.letztes?.rekord) this.rekorde += 1;
  }
}
