import { describe, expect, test } from 'vitest';
import { Kette } from '../src/welt/blasen/Kette';
import type { Blasensorte } from '../src/welt/typen';
import type { Welt } from '../src/welt/Welt';
import { BREIT, WERTE } from '../src/welt/werte';
import { BONUS } from '../src/leveldaten';
import { bad, laufe, neueWelt, reihe } from './hilfen';

function platze(w: Welt, sorte: Blasensorte, x: number, y: number, richtung: 1 | -1 = 1, zeichen?: string): void {
  w.bad.platze(w.bad.besuch(sorte, { x, y }, { x, y }, zeichen), new Kette('muffin', richtung));
}

describe('Wasserblase', () => {
  // Zwei Bretter wie eine Treppe, auf jedem ein Lurch
  const treppe = bad({ 9: reihe(12, 'l'), 10: reihe(5, '='.repeat(12)), 14: reihe(22, 'l'), 15: reihe(15, '='.repeat(12)) });

  test('das Wasser rinnt über Kanten hinunter und spült alle mit, das zählt als Kette', () => {
    const w = neueWelt(treppe);
    w.figuren[0].unverwundbar = 9999;
    platze(w, 'wasser', 50, 60);
    const e = laufe(w, WERTE.wasser.zeit + 5);
    expect(w.gegner).toHaveLength(0);
    expect(e.find((x) => x.art === 'weggetragen')).toMatchObject({ durch: 'wasser', anzahl: 2 });
    expect(w.punkte.muffin).toBeGreaterThanOrEqual(WERTE.kette.grundpunkte * 3);
  });

  test('Figuren rutschen mit, aber es tut ihnen nichts', () => {
    const w = neueWelt(bad());
    const f = w.figuren[0];
    const x = f.x;
    platze(w, 'wasser', x - 4, 140);
    laufe(w, 60);
    expect(f.x).toBeGreaterThan(x + 5);
    expect(f.herzen).toBe(3);
  });
});

test('die Föhnblase fegt ihre ganze Höhe leer, andere Bretter bleiben', () => {
  const w = neueWelt(bad({ 9: reihe(12, 'l', 20, 'l', 28, 'l'), 10: reihe(1, '='.repeat(38)), 15: reihe(20, 'l'), 16: reihe(1, '='.repeat(38)) }));
  platze(w, 'foehn', 30, 72);
  const e = laufe(w, 120);
  expect(w.gegner).toHaveLength(1);
  expect(e.find((x) => x.art === 'weggetragen')).toMatchObject({ durch: 'wind', anzahl: 3 });
});

test('besondere Blasen schweben von selbst herein und kommen nach dem Platzen wieder', () => {
  const w = neueWelt({ ...bad({ 20: reihe(3, 'M', 30, '#', 36, 'l'), 19: reihe(30, '#'), 18: reihe(30, '#') }), besucher: [{ sorte: 'wasser', spalte: 20, zeile: 8, ab: 50, alle: 100 }] });
  laufe(w, 300);
  const [b] = w.bad.blasen;
  expect(b).toMatchObject({ sorte: 'wasser' });
  expect(Math.abs(b.x - 164)).toBeLessThan(4);
  w.bad.platze(b);
  laufe(w, 90);
  expect(w.bad.blasen).toHaveLength(0);
  laufe(w, 20);
  expect(w.bad.blasen).toHaveLength(1);
});

describe('Fundstücke', () => {
  const mit = (was: 'shampoo' | 'schwamm' | 'ente'): Welt => {
    const w = neueWelt(bad());
    w.beute.legeFundstueck(was, { x: w.figuren[0].x, y: 168 });
    laufe(w, 3);
    return w;
  };

  test('Shampoo macht die Blasen eine Weile größer', () => {
    const w = mit('shampoo');
    w.bad.niese(w.figuren[0]);
    expect(w.bad.blasen[0]).toMatchObject({ r: WERTE.blase.klein.radius + 3, platz: 2 });
    laufe(w, WERTE.fundstuecke.shampoo.zeit);
    w.bad.niese(w.figuren[0]);
    expect(w.bad.blasen.at(-1)!.r).toBe(WERTE.blase.klein.radius);
  });

  test('der Schwamm macht schneller', () => {
    const w = mit('schwamm');
    laufe(w, 60, { muffin: { links: false, rechts: true, runter: false, sprung: false, niesen: false, neu: { sprung: false, niesen: false } } });
    expect(w.figuren[0].vx).toBeGreaterThan(WERTE.figur.muffin.tempo * 1.2);
  });

  test('die Badeente hält einmal her', () => {
    const w = neueWelt(bad({ 20: reihe(5, 'M', 30, 'l') }));
    const f = w.figuren[0];
    f.finde('ente');
    Object.assign(w.gegner[0], { x: f.x, y: f.y });
    const e = laufe(w, 5);
    expect(e.some((x) => x.art === 'ente')).toBe(true);
    expect(f).toMatchObject({ herzen: 3, ente: false, zustand: 'frei' });
  });
});

describe('HEU', () => {
  test('alle drei Buchstaben melden sich, die Reihenfolge ist egal', () => {
    const w = neueWelt(bad());
    platze(w, 'buchstabe', 100, 60, 1, 'U');
    platze(w, 'buchstabe', 100, 60, 1, 'H');
    expect(w.nimmEreignisse().some((e) => e.art === 'heu')).toBe(false);
    platze(w, 'buchstabe', 100, 60, 1, 'E');
    expect(w.nimmEreignisse().some((e) => e.art === 'heu')).toBe(true);
  });

  test('es kommt immer ein Buchstabe, der noch fehlt, und eine große Kette lockt ihn an', () => {
    const w = neueWelt({ ...bad({ 20: reihe(3, 'M', 30, '#', 36, 'l'), 19: reihe(30, '#'), 18: reihe(30, '#') }), buchstaben: true });
    w.buchstaben.add('H');
    w.nachschub.belohne(3);
    laufe(w, 2);
    expect(w.bad.blasen[0]).toMatchObject({ sorte: 'buchstabe', zeichen: 'E' });
  });

  test('das Heu-Zimmer dauert zwanzig Sekunden, bringt Salat und tut niemandem weh', () => {
    const w = neueWelt(BONUS, ['muffin', 'brownie']);
    const salat = w.beute.futter.length;
    expect(salat).toBeGreaterThan(30);
    laufe(w, WERTE.bonus.dauer - 2);
    expect(w.ablauf.phase).toBe('spielt');
    expect(w.beute.futter.length).toBeGreaterThan(salat);
    laufe(w, 3);
    expect(w.ablauf.phase).toBe('geschafft');
  });
});

test('geht lange nichts weiter, kommt die Hilfsblase und packt alle ein, auch Unerreichbare', () => {
  const w = neueWelt(bad({ 20: reihe(3, 'M', 30, '#', 36, 'l'), 19: reihe(30, '#'), 18: reihe(30, '#########') }));
  w.nachschub.ohneFortschritt = WERTE.ablauf.hilfeNach - 1;
  laufe(w, 200);
  const hilfe = w.bad.blasen.find((b) => b.sorte === 'hilfe')!;
  expect(Math.abs(hilfe.x - w.figuren[0].x)).toBeLessThan(40);
  expect(hilfe.x).toBeLessThan(BREIT);
  w.bad.platze(hilfe, new Kette('muffin'));
  expect(w.gegner.every((g) => g.gefangen)).toBe(true);
});
