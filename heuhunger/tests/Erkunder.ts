import { KACHEL, mitteX, unten } from '../src/welt/geometrie';
import { RUHE, type Eingabe, type Leveldaten, type Wer } from '../src/welt/typen';
import { Welt } from '../src/welt/Welt';
import { daten } from './Spieler';

type Taste = Exclude<keyof Eingabe, 'neu'>;
type Frisch = keyof Eingabe['neu'];

/** Kleiner, wiederholbarer Zufall. */
export function wuerfel(saat: number): () => number {
  let z = saat >>> 0;
  return () => {
    z = (z * 1664525 + 1013904223) >>> 0;
    return z / 2 ** 32;
  };
}

/** Eine unabhängige Kopie der ganzen Welt. Was sich nie ändert, teilen sich beide: Leveldaten, Werte und das Gelände. */
export function kopiere(welt: Welt): Welt {
  const { felder } = welt.karte as unknown as { felder: object };
  const fest: object[] = [welt.level, welt.daten, felder, welt.karte.funde, ...Object.values(welt.daten.futter)];
  const schon = new Map<object, object>(fest.map((f) => [f, f]));
  const kopie = (wert: unknown): unknown => {
    if (typeof wert !== 'object' || wert === null) return wert;
    const alt = schon.get(wert);
    if (alt) return alt;
    if (wert instanceof Map) {
      const m = new Map<unknown, unknown>();
      schon.set(wert, m);
      for (const [k, v] of wert) m.set(kopie(k), kopie(v));
      return m;
    }
    const neu = (Array.isArray(wert) ? [] : Object.create(Object.getPrototypeOf(wert) as object)) as Record<string, unknown>;
    schon.set(wert, neu);
    for (const k of Object.keys(wert)) neu[k] = kopie((wert as Record<string, unknown>)[k]);
    return neu;
  };
  return kopie(welt) as Welt;
}

const GRIFFE: Record<Wer, Taste[][]> = {
  muffin: [['rechts'], ['links'], ['rechts', 'sprung'], ['links', 'sprung'], ['rechts', 'runter'], ['links', 'runter'], ['sprung'], ['fressen'], ['sinn'], []],
  brownie: [['rechts'], ['links'], ['rechts', 'sprung'], ['links', 'sprung'], ['rechts', 'sprung'], ['sprung'], ['hoch'], ['fressen'], []],
};

export const druecke = (tasten: Taste[], frisch: boolean): Eingabe => ({
  ...RUHE,
  ...Object.fromEntries(tasten.map((t) => [t, true])),
  neu: { ...RUHE.neu, ...(frisch ? Object.fromEntries(tasten.filter((t): t is Taste & Frisch => t === 'sprung' || t === 'fressen').map((t) => [t, true])) : {}) },
});

export const neueWelt = (level: Leveldaten): Welt => new Welt(level, daten, true);

/** Woran sich zwei Lagen unterscheiden: Orte in halben Kacheln, Futter, Schalter, Gatter. */
function lage(w: Welt, wer: Wer): string {
  const f = w.hole(wer)!;
  const futter = w.brocken.filter((b) => !b.weg && b.art !== 'heupfropf').map((b) => `${Math.round(b.x / 8)},${Math.round(b.y / 16)},${b.stufe}`);
  const pfropfe = w.brocken.filter((b) => b.art === 'heupfropf').map((b) => (b.weg ? 9 : b.stufe)).join('');
  return [Math.round(mitteX(f) / 8), Math.round(unten(f) / 8), futter.join(';'), pfropfe, w.schalter.map((s) => +s.an).join(''), w.gatter.map((g) => +g.rastet).join('')].join('|');
}

export interface Suche {
  /** Diese Figur wird bewegt, die andere tut nichts. */
  wer: Wer;
  ziel?: (w: Welt) => boolean;
  /** Je kleiner, desto näher am Ziel. Lenkt die Suche, muss nicht genau sein. */
  weite?: (w: Welt) => number;
  runden: number;
  /** Diese Tasten bleiben unberührt. */
  ohne?: Taste[];
  saat?: number;
  /** Bei jedem Schritt gerufen, etwa um Verbotenes zu melden. */
  pruefe?: (w: Welt) => void;
}

/**
 * Probiert mit einer Figur planlos, aber gründlich alles aus: Von jeder bekannten Lage aus geht es
 * mit zufälligen Handgriffen weiter, seltene Lagen kommen öfter dran. Liefert die Welt am Ziel.
 */
export function erkunde(start: Welt, s: Suche): { gefunden?: Welt; lagen: Welt[] } {
  const zufall = wuerfel(s.saat ?? 7);
  const griffe = GRIFFE[s.wer].filter((g) => !g.some((t) => s.ohne?.includes(t)));
  const lagen: { welt: Welt; besuche: number; weite: number }[] = [];
  const bekannt = new Set<string>();
  const merke = (w: Welt): void => {
    const k = lage(w, s.wer);
    if (bekannt.has(k)) return;
    bekannt.add(k);
    lagen.push({ welt: kopiere(w), besuche: 0, weite: s.weite?.(w) ?? 0 });
  };
  if (s.ziel?.(start)) return { gefunden: start, lagen: [start] };
  merke(start);
  for (let runde = 0; runde < s.runden; runde++) {
    let wahl = lagen[Math.floor(zufall() * lagen.length)];
    for (let i = 0; i < 5; i++) {
      const andere = lagen[Math.floor(zufall() * lagen.length)];
      if (andere.besuche + andere.weite < wahl.besuche + wahl.weite) wahl = andere;
    }
    wahl.besuche++;
    const w = kopiere(wahl.welt);
    for (let n = 0; n < 5; n++) {
      const griff = griffe[Math.floor(zufall() * griffe.length)];
      const dauer = griff[0] === 'sinn' ? 34 : 3 + Math.floor(zufall() * 32);
      for (let i = 0; i < dauer; i++) {
        const e = druecke(griff, i === 0);
        w.schritt(s.wer === 'muffin' ? { muffin: e, brownie: RUHE } : { muffin: RUHE, brownie: e });
        w.ereignisse = [];
        s.pruefe?.(w);
        if (s.ziel?.(w)) return { gefunden: w, lagen: lagen.map((l) => l.welt) };
      }
      if (w.hole(s.wer)!.aufBoden && w.hole(s.wer)!.gefangen === 0) merke(w);
    }
  }
  return { lagen: lagen.map((l) => l.welt) };
}

export const spalte = (w: Welt, wer: Wer): number => mitteX(w.hole(wer)!) / KACHEL - 0.5;
export const hoehe = (w: Welt, wer: Wer): number => unten(w.hole(wer)!) / KACHEL;
