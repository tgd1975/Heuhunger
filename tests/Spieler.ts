import { readFileSync } from 'node:fs';
import { KACHEL, mitteX, unten } from '../src/welt/geometrie';
import { RUHE, type Eingabe, type Leveldaten, type Spieldaten, type Wer } from '../src/welt/typen';
import { Welt } from '../src/welt/Welt';

const lies = (pfad: string): unknown => JSON.parse(readFileSync(new URL(`../daten/${pfad}`, import.meta.url), 'utf8'));

export const daten = {
  bewegung: lies('bewegung.json'),
  futter: lies('futter.json'),
  pflanzen: lies('pflanzen.json'),
} as Spieldaten;

export const ladeLevel = (id: string): Leveldaten => lies(`level/${id}.json`) as Leveldaten;

type Taste = Exclude<keyof Eingabe, 'neu'>;

/** Spielt ein Level über dieselben Eingaben, die auch ein Mensch hat. */
export class Spieler {
  readonly welt: Welt;
  readonly gemeldet: string[] = [];
  /** So oft darf man erwischt werden, bevor der Test abbricht. */
  duldet = 0;

  constructor(level: string | Leveldaten) {
    this.welt = new Welt(typeof level === 'string' ? ladeLevel(level) : level, daten);
  }

  tick(tasten: Taste[] = [], neu: (keyof Eingabe['neu'])[] = []): void {
    const e: Eingabe = { ...RUHE, neu: { ...RUHE.neu } };
    for (const t of tasten) e[t] = true;
    for (const n of neu) e.neu[n] = true;
    this.welt.schritt(e);
    for (const x of this.welt.ereignisse) this.gemeldet.push(x.wer ? `${x.art}:${x.wer}` : x.art);
    this.welt.ereignisse = [];
    if (this.welt.erwischt > this.duldet) throw this.fehler('erwischt');
  }

  halte(tasten: Taste[], sekunden: number): this {
    for (let i = 0; i < sekunden * 60; i++) this.tick(tasten);
    return this;
  }

  warte(sekunden: number): this {
    return this.halte([], sekunden);
  }

  bis(bedingung: (w: Welt) => boolean, tasten: Taste[] = [], hoechstens = 15): this {
    for (let i = 0; i < hoechstens * 60; i++) {
      if (bedingung(this.welt)) return this;
      this.tick(tasten);
    }
    throw this.fehler('Bedingung trat nicht ein');
  }

  als(wer: Wer): this {
    if (this.welt.figur.wer !== wer) this.tick([], ['wechsel']);
    if (this.welt.figur.wer !== wer) throw this.fehler(`Kann nicht zu ${wer} wechseln`);
    return this;
  }

  /** Geht zur Spalte. `springt`: über Hindernisse und Lücken; `mit`: zusätzlich gehaltene Tasten. */
  geh(spalte: number, o: { springt?: boolean; mit?: Taste[]; hoechstens?: number; egal?: boolean } = {}): this {
    const ziel = spalte * KACHEL + KACHEL / 2;
    let fest = 0;
    let haelt = 0;
    for (let i = 0; i < (o.hoechstens ?? 14) * 60; i++) {
      const f = this.welt.figur;
      const dx = ziel - mitteX(f);
      if (this.welt.fertig || (Math.abs(dx) < 2 && f.aufBoden)) return this;
      const tasten: Taste[] = [...(o.mit ?? [])];
      if (Math.abs(dx) >= 1.6) tasten.push(dx > 0 ? 'rechts' : 'links');
      const neu: (keyof Eingabe['neu'])[] = [];
      if (haelt > 0) {
        haelt--;
        tasten.push('sprung');
      } else if (o.springt && f.aufBoden) {
        const v = dx > 0 ? f.x + f.b - 4 : f.x - 4;
        const abgrund = !this.welt.physik.traegt({ x: v, y: unten(f), b: 8, h: 12 }, f);
        if (fest > 3 || abgrund) {
          neu.push('sprung');
          tasten.push('sprung');
          haelt = 26;
          fest = 0;
        }
      }
      const vorher = f.x;
      this.tick(tasten, neu);
      fest = Math.abs(f.x - vorher) < 0.05 ? fest + 1 : 0;
      if (fest > 90 && o.egal) return this;
    }
    throw this.fehler(`Spalte ${spalte} nicht erreicht`);
  }

  /** Springt mit gehaltener Taste, bis die Figur wieder steht. */
  spring(richtung?: 'links' | 'rechts', sofort = true): this {
    const seite: Taste[] = richtung ? [richtung] : [];
    this.tick([...(sofort ? seite : []), 'sprung'], ['sprung']);
    for (let i = 0; i < 120; i++) {
      this.tick([...(sofort || i > 14 ? seite : []), 'sprung']);
      if (this.welt.figur.aufBoden) return this;
    }
    throw this.fehler('Sprung endet nicht');
  }

  friss(male = 1): this {
    for (let i = 0; i < male; i++) {
      this.tick(['fressen'], ['fressen']);
      this.bis((w) => w.figur.kauZeit === 0);
    }
    return this;
  }

  dreh(richtung: 'links' | 'rechts'): this {
    this.tick([richtung]);
    return this;
  }

  sinn(): this {
    return this.halte(['sinn'], 0.6);
  }

  maennchen(sekunden = 0.3): this {
    return this.halte(['hoch'], sekunden);
  }

  /** Stellt sich links neben ein Futterstück, Blick nach rechts. */
  links(art: string, nr = 0): this {
    const b = this.welt.brocken.filter((x) => x.art === art && !x.weg)[nr];
    const platz = (): number => (b.x - this.welt.figur.b / 2 - 2) / KACHEL - 0.5;
    return this.geh(platz() - 0.6, { springt: true }).geh(platz(), {}).dreh('rechts');
  }

  pfeif(): this {
    this.tick([], ['pfiff']);
    return this;
  }

  /** Ist der Schalter mit diesem Kartenzeichen an? */
  an(zeichen: string): boolean {
    return this.welt.schalter.some((x) => x.zeichen === zeichen && x.an);
  }

  spalte(wer: Wer): number {
    return (mitteX(this.welt.hole(wer)!) - KACHEL / 2) / KACHEL;
  }

  /** Höhe der Füße in Kacheln über der untersten Zeile. */
  zeile(wer: Wer): number {
    return unten(this.welt.hole(wer)!) / KACHEL;
  }

  fehler(was: string): Error {
    const orte = this.welt.figuren.map((f) => `${f.wer} S${this.spalte(f.wer).toFixed(1)} Z${this.zeile(f.wer).toFixed(1)} ${f.haltung}${f.mutlos ? ' mutlos' : ''}`);
    const futter = this.welt.brocken.filter((b) => !b.weg).map((b) => `${b.art}${b.stufe}@${(mitteX(b) / 16 - 0.5).toFixed(1)}/${(unten(b) / 16).toFixed(1)}`);
    const an = this.welt.schalter.map((s) => `${s.zeichen}${s.an ? '+' : '-'}`);
    return new Error(`${this.welt.level.id}: ${was}. Aktiv ${this.welt.figur.wer}. ${orte.join(' | ')} | ${futter.join(' ')} | ${an.join(' ')} | ${this.gemeldet.slice(-12).join(' ')}`);
  }
}

/** Jede Lösung holt alle Leckerli und wird nie erwischt. */
export function geschafft(s: Spieler): void {
  s.bis((w) => w.fertig, [], 3);
  const fehlt = s.welt.funde.filter((f) => f.art === 'leckerli' && !f.weg).map((f) => `Spalte ${Math.floor(f.x / KACHEL)}, Zeile ${Math.floor(f.y / KACHEL)}`);
  if (fehlt.length) throw s.fehler(`Leckerli liegen geblieben: ${fehlt.join('; ')}`);
}
