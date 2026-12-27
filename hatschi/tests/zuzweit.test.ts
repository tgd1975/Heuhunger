import { describe, expect, test } from 'vitest';
import type { Welt } from '../src/welt/Welt';
import { WERTE } from '../src/welt/werte';
import { bad, druck, laufe, neueWelt, reihe, tipp } from './hilfen';

const BEIDE = ['muffin', 'brownie'] as const;
/** Die beiden stehen nah beisammen, weit weg wartet ein Lurch hinter einer Mauer. */
const NAH = bad({ 20: reihe(5, 'M', 11, 'B', 30, '#', 36, 'l'), 19: reihe(30, '#'), 18: reihe(30, '#') });

function eingewickelt(): Welt {
  const w = neueWelt(NAH, [...BEIDE]);
  laufe(w, 25, (i) => ({ muffin: i ? druck() : tipp('niesen') }));
  return w;
}

describe('Einwickeln', () => {
  test('eine Blase auf die andere Figur wickelt sie ein, und sie schwebt hinauf', () => {
    const w = eingewickelt();
    const b = w.figur('brownie')!;
    expect(b.zustand).toBe('huelle');
    const y = b.y;
    laufe(w, 60);
    expect(b.y).toBeLessThan(y - 12);
  });

  test('nach drei Sekunden ist sie von selbst frei', () => {
    const w = eingewickelt();
    const e = laufe(w, WERTE.zuZweit.huelleZeit);
    expect(e.some((x) => x.art === 'ausgewickelt')).toBe(true);
    expect(w.figur('brownie')!.zustand).toBe('frei');
  });

  test('ein paarmal drücken geht schneller', () => {
    const w = eingewickelt();
    laufe(w, WERTE.zuZweit.befreiungsDrucke * 4, (i) => ({ brownie: i % 4 ? druck() : tipp('sprung') }));
    expect(w.figur('brownie')!.zustand).toBe('frei');
  });

  test('anstoßen befreit auch', () => {
    const w = eingewickelt();
    const [m, b] = BEIDE.map((x) => w.figur(x)!);
    Object.assign(m, { x: b.x - 24, y: 168 });
    const e = laufe(w, 40, { muffin: druck('rechts') });
    expect(e.find((x) => x.art === 'ausgewickelt')).toMatchObject({ wer: 'brownie' });
  });

  test('gleich danach ist sie kurz geschützt, die eigene Blase wickelt nie ein', () => {
    const w = eingewickelt();
    laufe(w, WERTE.zuZweit.huelleZeit);
    expect(w.figur('brownie')!.wickelschutz).toBeGreaterThan(0);
    const allein = neueWelt(NAH, ['muffin']);
    laufe(allein, 60, (i) => ({ muffin: i % 16 ? druck('rechts') : tipp('niesen', 'rechts') }));
    expect(allein.figuren[0].zustand).toBe('frei');
  });
});

describe('Herzen zu zweit', () => {
  const ohneHerz = (): Welt => {
    const w = neueWelt(NAH, [...BEIDE]);
    const b = w.figur('brownie')!;
    b.herzen = 0;
    b.setze('draussen');
    return w;
  };

  test('wer draußen ist, kommt mit einem Leckerli der anderen zurück', () => {
    const w = ohneHerz();
    w.beute.lege({ x: w.figur('muffin')!.x, y: 168 }, false);
    const e = laufe(w, 30);
    expect(e.find((x) => x.art === 'zurueck')).toMatchObject({ wer: 'brownie' });
    expect(w.figur('brownie')).toMatchObject({ zustand: 'frei', herzen: WERTE.herzen.nachRueckkehr });
  });

  test('solange jemand wartet, taucht von selbst eines auf', () => {
    const w = ohneHerz();
    laufe(w, WERTE.zuZweit.leckerliNach + 5);
    expect(w.beute.futter.some((f) => f.art === 'leckerli')).toBe(true);
  });

  test('erst wenn beide draußen sind, ist das Level gescheitert', () => {
    const w = ohneHerz();
    laufe(w, 5);
    expect(w.ablauf.phase).toBe('spielt');
    w.figur('muffin')!.setze('draussen');
    laufe(w, 1);
    expect(w.ablauf.phase).toBe('gescheitert');
  });

  test('Futter gehört, wer es zuerst nimmt', () => {
    const w = neueWelt(NAH, [...BEIDE]);
    w.beute.lege({ x: w.figur('brownie')!.x, y: 168 }, false);
    laufe(w, 30);
    expect(w.punkte).toEqual({ muffin: 0, brownie: 300 });
    expect(w.summe).toBe(300);
  });
});
