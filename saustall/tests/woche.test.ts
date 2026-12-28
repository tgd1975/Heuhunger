import { describe, expect, test } from 'vitest';
import { LEVEL } from '../src/leveldaten';
import type { Wer } from '../src/welt/typen';
import { tagespunkte, vorne, wochensieger, wochenstand, type Tagespunkte } from '../src/welt/Woche';
import { spiele } from './hilfen';
import { Welt } from '../src/welt/Welt';

const tag = (muffin: number, brownie: number): Tagespunkte => ({ muffin, brownie });

describe('Wer die Woche gewinnt', () => {
  test('ein Tag geht an die Seite mit mehr Punkten, unentschieden an niemanden', () => {
    expect([vorne(tag(2, 1)), vorne(tag(1, 2)), vorne(tag(3, 3))]).toEqual(['muffin', 'brownie', undefined]);
    expect(wochenstand([tag(100, 50), tag(200, 200), tag(0, 50)])).toEqual({ tage: tag(1, 1), punkte: tag(300, 300) });
  });

  test('mehr Tage schlagen mehr Punkte', () => {
    expect(wochensieger([tag(100, 50), tag(100, 50), tag(0, 5000)])).toBe('muffin');
  });

  test('bei gleich vielen Tagen zählen die Punkte der Woche', () => {
    expect(wochensieger([tag(100, 50), tag(0, 500), tag(70, 70)])).toBe('brownie');
    expect(wochensieger([tag(900, 900), tag(200, 100), tag(100, 150)])).toBe('muffin');
  });

  test('sind auch die gleich, bleibt es unentschieden', () => {
    expect(wochensieger([tag(100, 50), tag(50, 100), tag(70, 70)])).toBeUndefined();
    expect(wochensieger([])).toBeUndefined();
  });
});

describe('Eine ganze Woche', () => {
  /** Alle Tage der Reihe nach, mit denselben Eingaben wie Menschen */
  const woche = (wer: Wer[], traege: number[]): Tagespunkte[] => LEVEL.map((l) => tagespunkte(spiele(l, wer, traege)));

  test.each([[['muffin', 'brownie']], [['brownie', 'muffin']]] as [Wer[]][])('wer flinker ist, holt den Wochensieg: %s', (wer) => {
    for (const flink of [0, 1]) {
      const tage = woche(wer, flink ? [160, 1] : [1, 160]);
      expect(tage).toHaveLength(LEVEL.length);
      expect(wochenstand(tage).tage[wer[flink]]).toBe(LEVEL.length);
      expect(wochensieger(tage)).toBe(wer[flink]);
    }
  });

  test('tut niemand etwas, ist jeder Tag und die Woche unentschieden', () => {
    const tage = LEVEL.map((l) => {
      const welt = new Welt(l, ['muffin', 'brownie']);
      while (welt.phase !== 'tuer') welt.schritt({});
      expect(welt.sieger).toBeUndefined();
      return tagespunkte(welt);
    });
    expect(wochenstand(tage)).toEqual({ tage: tag(0, 0), punkte: tag(0, 0) });
    expect(wochensieger(tage)).toBeUndefined();
  });
});
