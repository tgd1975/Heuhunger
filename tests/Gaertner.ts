import { KACHEL, mitteX, trifft, unten } from '../src/welt/geometrie';
import type { Brocken } from '../src/welt/Brocken';
import type { Eingabe, Wer } from '../src/welt/typen';
import { Spieler } from './Spieler';

type Taste = Exclude<keyof Eingabe, 'neu'>;
/** Tasten für einen Schritt: gehalten und frisch gedrückt. */
type Zug = [Taste[], (keyof Eingabe['neu'])[]?];
export type Weg = Generator<Zug, void>;

/**
 * Spielt ein Gartenlevel mit beiden Figuren, jede auf ihrem eigenen Weg.
 * Gewechselt wird wie bei einem Menschen: wenn eine kugelrund ist, wenn ihr Beet leer ist oder wenn der Vogel kommt.
 */
export class Gaertner extends Spieler {
  /** Die gespielte Figur hat gerade nichts Dringendes zu tun. */
  private gibtAb = false;

  /** Ist das Nächste vor dem Maul essbar? Bei Lorbeer lässt man die Taste los. */
  private schmeckt(blick = this.welt.figur.blick): boolean {
    const f = this.welt.figur;
    const maul = { x: blick > 0 ? f.x + f.b / 2 : f.x - 10, y: f.y - 2, b: f.b / 2 + 10, h: f.h + 4 };
    const pflanze = this.welt.pflanzen.find((p) => p.nach === 0 && trifft(p, maul));
    return pflanze !== undefined && pflanze.art !== 'lorbeer';
  }

  /** Geht zur Spalte und frisst unterwegs alles außer Lorbeer. */
  *maeht(spalte: number, o: { mit?: Taste[]; springt?: boolean } = {}): Weg {
    const ziel = spalte * KACHEL + KACHEL / 2;
    let fest = 0;
    let haelt = 0;
    for (let i = 0; i < 60 * 60; i++) {
      const f = this.welt.figur;
      const dx = ziel - mitteX(f);
      if (Math.abs(dx) < 2 && f.aufBoden) return;
      const tasten: Taste[] = [...(o.mit ?? []), dx > 0 ? 'rechts' : 'links'];
      if (this.schmeckt(dx > 0 ? 1 : -1)) tasten.push('fressen');
      const vorne = { x: dx > 0 ? f.x + f.b - 4 : f.x - 4, y: unten(f), b: 8, h: 12 };
      const springt = haelt === 0 && o.springt && f.aufBoden && (fest > 3 || !this.welt.physik.traegt(vorne, f));
      if (springt) haelt = 27;
      if (haelt > 0) {
        haelt--;
        tasten.push('sprung');
      }
      const vorher = f.x;
      yield [tasten, springt ? ['sprung'] : []];
      fest = Math.abs(f.x - vorher) < 0.05 && !springt ? fest + 1 : 0;
    }
    throw this.fehler(`Spalte ${spalte} nicht erreicht`);
  }

  /** Voller Sprung, aber erst, wenn die Figur nicht mehr kugelrund ist. */
  *springt(richtung?: 'links' | 'rechts'): Weg {
    const seite: Taste[] = richtung ? [richtung] : [];
    while (this.welt.figur.rund > 0) yield [[]];
    yield [[...seite, 'sprung'], ['sprung']];
    while (!this.welt.figur.aufBoden) yield [[...seite, 'sprung']];
  }

  *machtMaennchen(): Weg {
    for (let i = 0; i < 20; i++) yield [['hoch']];
    yield [[]];
  }

  /** Mit einem kleinen Hüpfer auf ein Futterstück daneben. */
  *steigtAuf(b: Brocken): Weg {
    const richtung = mitteX(b) > mitteX(this.welt.figur) ? 'rechts' : 'links';
    while (this.welt.figur.rund > 0 || !b.aufBoden) yield [[]];
    yield [['sprung'], ['sprung']];
    for (let i = 0; !this.welt.figur.aufBoden; i++) {
      const f = this.welt.figur;
      const hinueber = unten(f) < b.y && Math.abs(mitteX(f) - mitteX(b)) > 2;
      yield [[...(i < 9 ? (['sprung'] as const) : []), ...(hinueber ? [richtung] as const : [])]];
    }
  }

  /** Gibt an die andere Figur ab, sobald die wieder kann. */
  *ruht(): Weg {
    this.gibtAb = true;
    yield [[]];
  }

  /** Lässt nur die aktive Figur einen Weg zu Ende gehen. */
  tut(weg: Weg): this {
    for (const zug of weg) this.tick(...zug);
    return this;
  }

  /** Spielt bis zum Ende der Zeit. Jede Figur macht dort weiter, wo sie aufgehört hat. */
  spieleZuZweit(wege: Record<Wer, Weg>): this {
    const w = this.welt;
    const satt = new Set<Wer>();
    for (let seit = 0; !w.fertig; seit++) {
      const f = w.figur;
      const andere = w.andere(f)!;
      const { phase, fortschritt } = w.gefahren;
      const schatten = phase === 'aktiv' || (phase === 'warnung' && fortschritt > 0.6);
      const steht = f.aufBoden && f.gefangen === 0 && f.haltung === 'normal';
      const pause = satt.has(f.wer) || this.gibtAb || f.rund > 0;
      const wechselt = schatten ? !f.deckung && andere.deckung : seit > 20 && pause && !satt.has(andere.wer) && andere.rund === 0;
      if (steht && wechselt) {
        this.gibtAb = false;
        this.tick([], ['wechsel']);
        seit = 0;
      } else if (f.gefangen > 0 || (schatten && f.deckung)) {
        this.tick(this.schmeckt() ? ['fressen'] : []);
      } else {
        const zug = wege[f.wer].next();
        if (zug.done) satt.add(f.wer);
        this.tick(...(zug.done ? ([[]] as Zug) : zug.value));
      }
    }
    return this;
  }
}
