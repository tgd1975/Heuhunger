import type { Figurkoerper } from '../src/welt/Figurkoerper';
import { KACHEL, mitteX, unten } from '../src/welt/geometrie';
import { RUHE, type Eingabe, type Wer } from '../src/welt/typen';
import type { Welt } from '../src/welt/Welt';

export type Taste = Exclude<keyof Eingabe, 'neu'>;
type Frisch = keyof Eingabe['neu'];

/** Was die andere Figur tut, während eine geführt wird: nichts, im Männchen bleiben oder mitlaufen. */
export type Mithilfe = 'maennchen' | 'folgt' | undefined;

export const eingabe = (tasten: readonly Taste[], neu: readonly Frisch[] = []): Eingabe => ({
  ...RUHE,
  ...Object.fromEntries(tasten.map((t) => [t, true])),
  neu: { ...RUHE.neu, ...Object.fromEntries(neu.map((t) => [t, true])) },
});

const andere = (wer: Wer): Wer => (wer === 'muffin' ? 'brownie' : 'muffin');

function rechne(w: Welt, e: Parameters<Welt['schritt']>[0]): void {
  w.schritt(e);
  w.ereignisse = [];
}

/**
 * Macht alles bereit, damit `wer` geführt werden kann. Allein heißt das wechseln, pfeifen oder Brownie
 * im Männchen stehen lassen, mit denselben Tasten wie im Spiel. Liefert false, wenn das gerade nicht geht.
 */
export function nimm(w: Welt, wer: Wer, mit: Mithilfe): boolean {
  if (w.zuZweit) return true;
  const wechsle = (gehalten: Taste[]): void => rechne(w, eingabe(gehalten, ['wechsel']));
  if (mit === 'maennchen') {
    if (w.figur.wer === wer) wechsle([]);
    for (let i = 0; i < 18; i++) rechne(w, eingabe(['hoch']));
  }
  if (w.figur.wer !== wer) wechsle(mit === 'maennchen' ? ['hoch'] : []);
  if (w.figur.wer !== wer) return false;
  if (w.andere(w.figur) && w.andere(w.figur)!.folgt !== (mit === 'folgt')) rechne(w, eingabe([], ['pfiff']));
  return true;
}

/** Ein Simulationsschritt, in dem nur diese Figur geführt wird. */
export function fuehre(w: Welt, wer: Wer, tasten: readonly Taste[], neu: readonly Frisch[], mit: Mithilfe): void {
  const e = eingabe(tasten, neu);
  if (!w.zuZweit) return rechne(w, e);
  const hilfe = mit === 'maennchen' ? eingabe(['hoch']) : mit === 'folgt' ? eingabe(tasten.filter((t) => t === 'links' || t === 'rechts')) : RUHE;
  rechne(w, { [wer]: e, [andere(wer)]: hilfe } as Parameters<Welt['schritt']>[0]);
}

export const spalte = (w: Welt, wer: Wer): number => mitteX(w.hole(wer)!) / KACHEL - 0.5;
export const zeile = (w: Welt, wer: Wer): number => unten(w.hole(wer)!) / KACHEL;

// --- Handgriffe ----------------------------------------------------------------------

export type Zug = { tasten: Taste[]; neu?: Frisch[] };
/** Ein Handgriff liefert für jeden Schritt, was gedrückt ist, und nichts, wenn er zu Ende ist. */
export type Handgriff = (w: Welt, f: Figurkoerper) => (i: number) => Zug | undefined;

/** Läuft in eine Richtung oder zu einer Spalte. Springt auf Wunsch über Hindernisse und Lücken, wie es Menschen auch tun. */
export const laufe = (wohin: { richtung: 1 | -1 } | { spalte: number }, dauer: number, art: 'geht' | 'springt' | 'kriecht'): Handgriff => (w, f) => {
  let fest = 0;
  let haelt = 0;
  let vorher = f.x;
  return (i) => {
    const dx = 'spalte' in wohin ? wohin.spalte * KACHEL + KACHEL / 2 - mitteX(f) : wohin.richtung * 99;
    fest = i > 0 && Math.abs(f.x - vorher) < 0.05 ? fest + 1 : 0;
    vorher = f.x;
    if (i >= dauer || (Math.abs(dx) < 1.6 && f.aufBoden) || (fest > 20 && art !== 'springt' && !f.schiebt) || fest > 80) return undefined;
    const tasten: Taste[] = Math.abs(dx) < 1.6 ? [] : [dx > 0 ? 'rechts' : 'links'];
    if (art === 'kriecht') tasten.push('runter');
    if (haelt > 0) {
      haelt--;
      return { tasten: [...tasten, 'sprung'] };
    }
    if (art !== 'springt' || !f.aufBoden) return { tasten };
    const vorne = { x: dx > 0 ? f.x + f.b - 4 : f.x - 4, y: unten(f), b: 8, h: 12 };
    if (fest <= 3 && w.physik.traegt(vorne, f)) return { tasten };
    haelt = 26;
    fest = 0;
    return { tasten: [...tasten, 'sprung'], neu: ['sprung'] };
  };
};

/** Ein Sprung mit gehaltener Taste. `nach`: so viele Schritte geht es zuerst gerade hinauf. */
export const huepfe = (seite: 'links' | 'rechts' | undefined, nach = 0, frisstBei?: number): Handgriff => (_, f) => (i) => {
  if (i > 3 && f.aufBoden) return undefined;
  if (i > 120) return undefined;
  const tasten: Taste[] = ['sprung', ...(seite && i >= nach ? [seite] : [])];
  if (i === frisstBei) tasten.push('fressen');
  return { tasten, neu: i === 0 ? ['sprung'] : i === frisstBei ? ['fressen'] : [] };
};

export const halte = (tasten: Taste[], dauer: number): Handgriff => () => (i) => (i < dauer ? { tasten } : undefined);

export const friss = (geduckt = false): Handgriff => (_, f) => (i) =>
  i > 0 && f.kauZeit === 0 ? undefined : { tasten: geduckt ? ['runter', 'fressen'] : ['fressen'], neu: i === 0 ? ['fressen'] : [] };
