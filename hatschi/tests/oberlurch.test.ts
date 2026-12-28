import { expect, test } from 'vitest';
import { LEVEL } from '../src/leveldaten';
import { Kette } from '../src/welt/blasen/Kette';
import { Kleinlurch } from '../src/welt/gegner/Kleinlurch';
import type { Oberlurch } from '../src/welt/gegner/Oberlurch';
import type { Wer } from '../src/welt/typen';
import type { Welt } from '../src/welt/Welt';
import { WERTE } from '../src/welt/werte';
import { laufe, neueWelt } from './hilfen';

const W = WERTE.oberlurch;
const kampf = (wer: Wer[] = ['muffin']): { w: Welt; o: Oberlurch; kleine: () => number } => {
  const w = neueWelt(LEVEL[19], wer);
  for (const f of w.figuren) f.unverwundbar = 99999;
  return { w, o: w.gegner.find((g) => g.gross) as Oberlurch, kleine: () => w.gegner.filter((g) => g instanceof Kleinlurch).length };
};

test('jeder Treffer schlägt kleine Lurche heraus, und er schrumpft', () => {
  const { w, o, kleine } = kampf();
  const breit = o.halb;
  o.verletze(w, W.schadenJeKleiner * 2, new Kette('muffin', 1));
  expect(kleine()).toBe(2);
  o.verletze(w, 40, new Kette('muffin', 1));
  expect(o.stufe).toBe(1);
  expect(o.halb).toBeLessThan(breit);
  expect(kleine()).toBeLessThanOrEqual(W.kleineHoechstens);
});

test('fängt sie niemand, ziehen sie heim, und er wächst wieder', () => {
  const { w, o, kleine } = kampf();
  o.verletze(w, 20, new Kette('muffin', 1));
  const leben = o.leben;
  const n = kleine();
  const e = laufe(w, W.heimNach + 700);
  expect(e.some((x) => x.art === 'heimweh')).toBe(true);
  expect(e.filter((x) => x.art === 'waechst')).toHaveLength(n);
  expect(o.leben).toBe(leben + n * W.heilt);
  expect(kleine()).toBe(0);
});

test('er wächst nie über seine Anfangsgröße hinaus', () => {
  const { w, o } = kampf();
  o.verletze(w, 3, new Kette('muffin', 1));
  o.nimmAuf(w, new Kleinlurch(99, o.x, o.y, () => 0.5, o));
  expect(o.leben).toBe(o.voll);
});

test('am Ende liegt das ganze Gemüse da, und die kleinen sind auch weg', () => {
  const { w, o, kleine } = kampf();
  o.verletze(w, 30, new Kette('muffin', 1));
  const e = [...w.nimmEreignisse()];
  o.verletze(w, 999, new Kette('muffin', 1));
  e.push(...w.nimmEreignisse());
  expect(e.some((x) => x.art === 'besiegt')).toBe(true);
  expect(kleine()).toBe(0);
  laufe(w, 60);
  expect(w.beute.futter.length + w.punkte.muffin / 1000).toBeGreaterThan(5);
});

test('zu zweit hält er mehr aus', () => expect(kampf(['muffin', 'brownie']).o.voll).toBeGreaterThan(kampf().o.voll));
