import { describe, expect, test } from 'vitest';
import type { Wer } from '../src/welt/typen';
import { Blase } from '../src/welt/blasen/Blase';
import { WERTE } from '../src/welt/werte';
import { bad, druck, laufe, neueWelt, reihe, setze, tipp } from './hilfen';

/** Ein Lurch, der gleich vor der Nase wartet. */
const GEGENUEBER = bad({ 20: reihe(5, 'M', 5 + 28, 'B', 10, 'l') });

function flugweite(wer: Wer): number {
  const w = neueWelt(bad({ 20: reihe(3, wer === 'muffin' ? 'M' : 'B') }), [wer]);
  const von = w.figuren[0].x;
  laufe(w, 1, { [wer]: tipp('niesen') });
  const b = w.bad.blasen[0];
  while (b.fliegt) laufe(w, 1);
  return b.x - von;
}

describe('Niesen', () => {
  test('Muffins Blase ist klein und fliegt weiter, Brownies ist groß', () => {
    expect(flugweite('muffin')).toBeGreaterThan(flugweite('brownie') + 15);
    expect(WERTE.blase.klein.radius).toBeLessThan(WERTE.blase.gross.radius);
  });

  test('zwischen zwei Niesern ist eine kurze Pause, Brownie braucht länger', () => {
    const anzahl = (['muffin', 'brownie'] as const).map((wer) => {
      const w = neueWelt(bad(), [wer]);
      return laufe(w, 60, (i) => ({ [wer]: i % 2 ? druck() : tipp('niesen') })).filter((e) => e.art === 'niest').length;
    });
    expect(anzahl[0]).toBeGreaterThan(anzahl[1]);
    expect(anzahl[1]).toBeGreaterThanOrEqual(2);
  });

  test('dann steigt sie, bleibt unter der Decke hängen und platzt nach einer Weile von selbst', () => {
    const w = neueWelt(bad());
    laufe(w, 1, { muffin: tipp('niesen') });
    const b = w.bad.blasen[0];
    laufe(w, 480);
    expect(b.y).toBeLessThan(30);
    expect(b.y - b.r).toBeGreaterThanOrEqual(8);
    const vorher = b.unruhe;
    laufe(w, 100);
    expect(b.unruhe).toBeGreaterThan(vorher);
    const e = laufe(w, 40);
    expect(e.find((x) => x.art === 'platzt')).toMatchObject({ glied: 0, gegner: 0 });
  });

  test('Blasen drängen einander auseinander', () => {
    const w = neueWelt(bad());
    for (const x of [160, 162, 164]) {
      const b = new Blase(x, 'muffin', 'klein', x, 60, 1);
      b.fliegt = false;
      b.vx = 0;
      w.bad.blasen.push(b);
    }
    laufe(w, 200);
    const [a, b, c] = w.bad.blasen;
    for (const [p, q] of [[a, b], [b, c], [a, c]]) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(12);
  });
});

describe('Fangen', () => {
  test('eine fliegende Blase fängt den Lurch', () => {
    const w = neueWelt(GEGENUEBER);
    const e = laufe(w, 30, (i) => ({ muffin: i ? druck() : tipp('niesen') }));
    expect(e.some((x) => x.art === 'faengt')).toBe(true);
    expect(w.gegner[0].gefangen).toBe(true);
    expect(w.bad.blasen[0].inhalt).toHaveLength(1);
  });

  test('Brownie fängt zwei auf einmal, Muffin nur einen', () => {
    const zwei = (wer: Wer): number => {
      const w = neueWelt(bad({ 20: reihe(5, wer === 'muffin' ? 'M' : 'B', 8, 'l', 9, 'l') }), [wer]);
      laufe(w, 30, (i) => ({ [wer]: i ? druck() : tipp('niesen') }));
      return w.gegner.filter((g) => g.gefangen).length;
    };
    expect(zwei('muffin')).toBe(1);
    expect(zwei('brownie')).toBe(2);
  });

  test('nach etwa zehn Sekunden bricht er aus und ist eine Weile schneller', () => {
    const w = neueWelt(GEGENUEBER);
    laufe(w, 30, (i) => ({ muffin: i ? druck() : tipp('niesen') }));
    w.figuren[0].unverwundbar = 10000;
    laufe(w, WERTE.gefangen.zeit - 60);
    expect(w.gegner[0].gefangen).toBe(true);
    const e = laufe(w, 60);
    expect(e.some((x) => x.art === 'befreit')).toBe(true);
    const [g] = w.gegner;
    expect(g.gefangen).toBe(false);
    expect(g.gereizt).toBeGreaterThan(0);
    laufe(w, 300);
    const schnell = Math.abs(g.vx);
    expect(schnell).toBeGreaterThan(WERTE.gegner.lurch.tempo * 0.4);
    laufe(w, WERTE.gefangen.gereiztZeit);
    expect(g.gereizt).toBe(0);
  });

  test('eine Blase, die nur noch schwebt, fängt niemanden', () => {
    const w = neueWelt(bad({ 20: setze(reihe(3, 'M'), 20, 'l') }));
    const b = new Blase(1, 'muffin', 'klein', 164, 162, 1);
    b.fliegt = false;
    b.vx = 0;
    b.alter = 20;
    w.bad.blasen.push(b);
    laufe(w, 20);
    expect(w.gegner[0].gefangen).toBe(false);
  });
});
