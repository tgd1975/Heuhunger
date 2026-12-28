import type { Brocken } from '../src/welt/Brocken';
import { KACHEL, mitteX, trifft, unten } from '../src/welt/geometrie';
import type { Wer } from '../src/welt/typen';
import type { Welt } from '../src/welt/Welt';
import { spalte, zeile, type Mithilfe } from './Hand';
import type { Teilziel } from './Suche';

/** Die Bausteine, aus denen die Ratgeber der Level ihre Vorschläge zusammensetzen. */

export type Lage = (w: Welt) => boolean;
/** Findet ein Futterstück in der Welt. Nach einer Kopie ist es ein anderes Objekt, deshalb nie das Stück selbst merken. */
export type Stueck = (w: Welt) => Brocken | undefined;
type Mehr = Partial<Omit<Teilziel, 'wer' | 'was' | 'ziel'>>;

export const steht = (w: Welt, wer: Wer): boolean => w.hole(wer)!.aufBoden && w.hole(wer)!.gefangen === 0;
export const an = (w: Welt, zeichen: string): boolean => w.schalter.some((s) => s.zeichen === zeichen && s.an);
export const futterX = (b: Brocken): number => mitteX(b) / KACHEL - 0.5;
export const futterY = (b: Brocken): number => unten(b) / KACHEL;

/** Das Futter dieser Art, das zuerst in diesem Bereich lag oder hing. */
export const stueck = (art: string, von = 0, bis = 999): Stueck => (w) => {
  const { herkunft } = w as unknown as { herkunft: Map<Brocken, { spalte: number }> };
  return w.brocken.find((b) => b.art === art && !b.weg && herkunft.get(b)!.spalte >= von && herkunft.get(b)!.spalte <= bis);
};

/** Hält dieses Futter die Platte allein? */
export const beschwert = (w: Welt, s: Stueck, zeichen: string): boolean => {
  const b = s(w);
  return b !== undefined && b.aufBoden && w.schalter.some((x) => x.zeichen === zeichen && x.an && b.jetzt.gewicht >= x.noetig && trifft(b, x));
};

/** Geht zu dieser Spalte und bleibt dort stehen. `y`: Zeile der Füße. */
export const nach = (wer: Wer, x: number, o: Mehr & { y?: number; genau?: number } = {}): Teilziel => {
  const { y, genau = 0.7, ...mehr } = o;
  return {
    wer, was: `nach ${x}${y === undefined ? '' : `/${y}`}`, zu: () => ({ x, y }),
    ziel: (w) => steht(w, wer) && Math.abs(spalte(w, wer) - x) < genau && (y === undefined || Math.abs(zeile(w, wer) - y) < 0.3),
    ...mehr,
  };
};

export const schafft = (wer: Wer, was: string, ziel: Lage, x: number, y?: number, mehr: Mehr = {}): Teilziel => ({ wer, was, ziel, zu: () => ({ x, y }), ...mehr });

/** Brownie stellt sich hin, Muffin steigt auf sie. Im Männchen kommt er eine Kachel höher. */
export const leiter = (x: number, y: number, was: string, ziel: Lage, zu: { x: number; y?: number }, maennchen = false): Teilziel[] => [
  nach('brownie', x, { y, genau: 0.5 }),
  { wer: 'muffin', was: `${was} über Brownie`, ziel, zu: () => zu, mit: maennchen ? 'maennchen' : undefined, runden: 500 },
];

const neben = (w: Welt, wer: Wer, b: Brocken, richtung: number): number => Math.abs(spalte(w, wer) - (futterX(b) - richtung * 1.3)) + Math.abs(zeile(w, wer) - futterY(b)) * 2;

/** Schiebt Futter, bis `ziel` gilt. `x` ist die Spalte, wo es hinsoll. */
export const schiebe = (wer: Wer, s: Stueck, x: number, was: string, ziel: Lage, mit?: Mithilfe, runden = 350): Teilziel => ({
  wer, was: `schiebt ${was}`, ziel, mit, runden, schub: x,
  zu: (w) => {
    const b = s(w);
    return b ? { x: futterX(b) + (x > futterX(b) ? -1.3 : 1.3), y: futterY(b) } : { x };
  },
  weite: (w) => {
    const b = s(w);
    return b ? Math.abs(futterX(b) - x) * 1.5 + neben(w, wer, b, Math.sign(x - futterX(b))) / 3 : 99;
  },
});

export const beschwere = (wer: Wer, s: Stueck, zeichen: string, x: number, runden?: number): Teilziel =>
  schiebe(wer, s, x, `Futter auf ${zeichen}`, (w) => beschwert(w, s, zeichen), undefined, runden);

export const hole = (s: Stueck): Teilziel => ({
  wer: 'brownie', was: 'holt Futter herunter', ziel: (w) => s(w) !== undefined && !s(w)!.haengt && s(w)!.aufBoden,
  zu: (w) => ({ x: s(w) ? futterX(s(w)!) : 0, y: s(w) ? futterY(s(w)!) + 2 : 0 }),
});

const zu = (s: Stueck, wer: Wer) => (w: Welt): { x: number; y?: number } => {
  const b = s(w);
  return b ? { x: futterX(b), y: Math.ceil(futterY(b)) } : { x: spalte(w, wer) };
};

/** Beißt so oft, bis das Stück diese Stufe hat. */
export const beisse = (wer: Wer, s: Stueck, stufe: number): Teilziel => ({
  wer, was: 'beißt Futter an', frisst: true, ziel: (w) => s(w) !== undefined && s(w)!.stufe === stufe, zu: zu(s, wer),
});

const gefressen = (w: Welt): number => w.brocken.filter((b) => b.weg).length;

/** Frisst das Stück ganz auf, danach liegt ein neues am alten Platz. */
export const frissAuf = (jetzt: Welt, wer: Wer, s: Stueck): Teilziel => {
  const vorher = gefressen(jetzt);
  return { wer, was: 'frisst Futter auf', frisst: true, ziel: (w) => gefressen(w) > vorher, zu: zu(s, wer) };
};
