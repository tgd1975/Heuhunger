import type { Blase } from '../blasen/Blase';
import type { Kette } from '../blasen/Kette';
import type { Grosser } from '../gegner/Grosser';
import type { Welt } from '../Welt';
import { WERTE } from '../werte';
import { Luftstoss } from './Luftstoss';
import { Schwall } from './Schwall';
import type { Wirkung } from './Wirkung';

/** Was passiert, wenn eine besondere Blase platzt. */
export class Wirkungen {
  readonly laufende: Wirkung[] = [];

  constructor(private readonly welt: Welt) {}

  loese(b: Blase, kette: Kette): void {
    const { welt } = this;
    welt.melde({ art: 'wirkung', sorte: b.sorte, wer: kette.wer, x: b.x, y: b.y, zeichen: b.zeichen });
    if (b.sorte === 'wasser') this.laufende.push(new Schwall(welt, kette, b.x, b.y));
    else if (b.sorte === 'foehn') this.laufende.push(new Luftstoss(welt, kette, b.x, b.y));
    else if (b.sorte === 'buchstabe') this.sammle(b.zeichen!);
    else if (b.sorte === 'hilfe') this.hilf(kette);
  }

  schritt(): void {
    for (const w of [...this.laufende]) {
      w.schritt();
      if (w.vorbei) this.laufende.splice(this.laufende.indexOf(w), 1);
    }
  }

  private sammle(zeichen: string): void {
    const { buchstaben } = this.welt;
    buchstaben.add(zeichen);
    if ([...WERTE.buchstaben.wort].every((z) => buchstaben.has(z))) this.welt.melde({ art: 'heu' });
  }

  /** Die Hilfsblase packt alle ein, wo sie gerade sind. So bleibt niemand unerreichbar. */
  private hilf(kette: Kette): void {
    const { welt } = this;
    for (const g of [...welt.gegner]) {
      if (g.gefangen) continue;
      if (g.gross) (g as Grosser).verletze(welt, WERTE.grosse.schadenHilfe, kette);
      else welt.bad.packeEin(g);
    }
  }
}
