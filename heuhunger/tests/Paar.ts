import { KACHEL, mitteX, unten } from '../src/welt/geometrie';
import type { Figurkoerper } from '../src/welt/Figurkoerper';
import { RUHE, type Eingabe, type Leveldaten, type Paareingabe, type Wer } from '../src/welt/typen';
import { Welt } from '../src/welt/Welt';
import { daten, ladeLevel } from './Spieler';

export type Taste = Exclude<keyof Eingabe, 'neu'>;
type Frisch = keyof Eingabe['neu'];
/** Was eine Person in einem Schritt drückt: gehalten und frisch. */
export type Zug = [Taste[], Frisch[]?];
export type Weg = Generator<Zug, void>;

const eingabe = ([tasten, neu = []]: Zug): Eingabe => {
  const e: Eingabe = { ...RUHE, neu: { ...RUHE.neu } };
  for (const t of tasten) e[t] = true;
  for (const n of neu) e.neu[n] = true;
  return e;
};

/** Zwei Personen spielen gleichzeitig: Jede hat ihren eigenen Weg, in jedem Schritt drücken beide etwas. */
export class Paar {
  readonly welt: Welt;
  readonly gemeldet: string[] = [];
  duldet = 0;

  constructor(level: string | Leveldaten) {
    this.welt = new Welt(typeof level === 'string' ? ladeLevel(level) : level, daten, true);
  }

  tick(muffin: Zug = [[]], brownie: Zug = [[]]): void {
    this.welt.schritt({ muffin: eingabe(muffin), brownie: eingabe(brownie) } satisfies Paareingabe);
    for (const x of this.welt.ereignisse) this.gemeldet.push(x.wer ? `${x.art}:${x.wer}` : x.art);
    this.welt.ereignisse = [];
    if (this.welt.erwischt > this.duldet) throw this.fehler('erwischt');
  }

  halte(muffin: Taste[], brownie: Taste[], sekunden: number): this {
    for (let i = 0; i < sekunden * 60; i++) this.tick([muffin], [brownie]);
    return this;
  }

  /** Lässt beide Wege nebeneinander laufen, bis beide zu Ende sind oder das Level geschafft ist. */
  spiele(wege: Partial<Record<Wer, Weg>>, hoechstens = 120): this {
    const fertig = { muffin: !wege.muffin, brownie: !wege.brownie };
    const naechster = (wer: Wer): Zug => {
      if (fertig[wer]) return [[]];
      const zug = wege[wer]!.next();
      if (zug.done) fertig[wer] = true;
      return zug.done ? [[]] : zug.value;
    };
    for (let i = 0; i < hoechstens * 60; i++) {
      if (this.welt.fertig || (fertig.muffin && fertig.brownie)) return this;
      this.tick(naechster('muffin'), naechster('brownie'));
    }
    throw this.fehler('Wege enden nicht');
  }

  figur(wer: Wer): Figurkoerper {
    return this.welt.hole(wer)!;
  }

  spalte(wer: Wer): number {
    return mitteX(this.figur(wer)) / KACHEL - 0.5;
  }

  an(zeichen: string): boolean {
    return this.welt.schalter.some((x) => x.zeichen === zeichen && x.an);
  }

  fehler(was: string): Error {
    const orte = this.welt.figuren.map((f) => `${f.wer} S${this.spalte(f.wer).toFixed(1)} Z${(unten(f) / KACHEL).toFixed(1)} ${f.haltung}`);
    const futter = this.welt.brocken.filter((b) => !b.weg).map((b) => `${b.art}${b.stufe}@${(mitteX(b) / 16 - 0.5).toFixed(1)}/${(unten(b) / 16).toFixed(1)}`);
    const an = this.welt.schalter.map((s) => `${s.zeichen}${s.an ? '+' : '-'}`);
    return new Error(`${this.welt.level.id} zu zweit: ${was}. ${orte.join(' | ')} | ${futter.join(' ')} | ${an.join(' ')} | ${this.gemeldet.slice(-12).join(' ')}`);
  }
}

/** Eine der beiden Personen: ihre Handgriffe als Wege, die sich aneinanderhängen lassen. */
export class Person {
  constructor(
    private readonly paar: Paar,
    private readonly wer: Wer,
  ) {}

  private get f(): Figurkoerper {
    return this.paar.figur(this.wer);
  }

  *geh(spalte: number, o: { springt?: boolean; mit?: Taste[] } = {}): Weg {
    const ziel = spalte * KACHEL + KACHEL / 2;
    let fest = 0;
    let haelt = 0;
    for (let i = 0; i < 20 * 60; i++) {
      const { f } = this;
      const dx = ziel - mitteX(f);
      if (Math.abs(dx) < 2 && f.aufBoden) return;
      const tasten: Taste[] = [...(o.mit ?? [])];
      if (Math.abs(dx) >= 1.6) tasten.push(dx > 0 ? 'rechts' : 'links');
      let springt = false;
      if (haelt > 0) {
        haelt--;
        tasten.push('sprung');
      } else if (o.springt && f.aufBoden) {
        const vorne = { x: dx > 0 ? f.x + f.b - 4 : f.x - 4, y: unten(f), b: 8, h: 12 };
        springt = fest > 3 || !this.paar.welt.physik.traegt(vorne, f);
        if (springt) {
          tasten.push('sprung');
          haelt = 26;
          fest = 0;
        }
      }
      const vorher = f.x;
      yield [tasten, springt ? ['sprung'] : []];
      fest = Math.abs(f.x - vorher) < 0.05 ? fest + 1 : 0;
    }
    throw this.paar.fehler(`${this.wer} erreicht Spalte ${spalte} nicht`);
  }

  *spring(richtung?: 'links' | 'rechts'): Weg {
    const seite: Taste[] = richtung ? [richtung] : [];
    yield [[...seite, 'sprung'], ['sprung']];
    while (!this.f.aufBoden) yield [[...seite, 'sprung']];
  }

  *friss(male = 1): Weg {
    for (let i = 0; i < male; i++) {
      yield [['fressen'], ['fressen']];
      while (this.f.kauZeit > 0) yield [[]];
    }
  }

  *halte(tasten: Taste[], sekunden: number): Weg {
    for (let i = 0; i < sekunden * 60; i++) yield [tasten];
  }

  *bis(bedingung: () => boolean, tasten: Taste[] = [], hoechstens = 40): Weg {
    for (let i = 0; !bedingung(); i++) {
      if (i > hoechstens * 60) throw this.paar.fehler(`${this.wer} wartet vergeblich`);
      yield [tasten];
    }
  }

  *pfeif(): Weg {
    yield [[], ['pfiff']];
  }

  /** Stellt sich links neben ein Futterstück, Blick nach rechts. */
  *links(art: string, nr = 0): Weg {
    const b = this.paar.welt.brocken.filter((x) => x.art === art && !x.weg)[nr];
    const platz = (): number => (b.x - this.f.b / 2 - 2) / KACHEL - 0.5;
    yield* this.geh(platz() - 0.6, { springt: true });
    yield* this.geh(platz());
    yield [['rechts']];
  }
}

/** Beide im Ziel, alle Leckerli geholt. */
export function geschafft(p: Paar): void {
  for (let i = 0; i < 180 && !p.welt.fertig; i++) p.tick();
  if (!p.welt.fertig) throw p.fehler('nicht geschafft');
  if (p.welt.funde.some((f) => f.art === 'leckerli' && !f.weg)) throw p.fehler(`Leckerli liegen geblieben: ${p.welt.funde.filter((f) => f.art === 'leckerli' && !f.weg).map((f) => Math.floor(f.x / KACHEL)).join(', ')}`);
}
