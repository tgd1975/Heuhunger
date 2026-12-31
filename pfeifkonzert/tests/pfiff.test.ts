import { describe, expect, it } from 'vitest';
import { toeneVon } from '../src/welt/melodien';
import { Testspieler } from './Testspieler';

/** Im Vorzimmer bei der Uhr, weit weg von der Kellertür */
function beiDerUhr(): { s: Testspieler; auf: number[] } {
  const s = new Testspieler('muffin');
  s.bisZumHeft();
  s.geh(s.welt.dingDaten('uhr').x);
  expect(Math.abs(s.welt.x - s.welt.dingDaten('kellertuer').x)).toBeGreaterThan(100);
  return { s, auf: toeneVon(s.welt.melodien, 'auf') };
}

const geheHin = (s: Testspieler): void => {
  s.warte(4);
  s.fertig();
};

describe('Antippen und gleich pfeifen', () => {
  it('wirkt bei der Ankunft am angetippten Ziel, auch wenn alle vier Töne schon unterwegs fallen', () => {
    const { s, auf } = beiDerUhr();
    s.tu({ ziel: 'kellertuer' });
    for (const ton of auf) s.tu({ ton });
    // Noch unterwegs: Es wartet, und mehr zählt nicht mit.
    s.tu({ ton: 0 });
    expect(s.welt.kasterl.toene).toEqual(auf);
    expect(s.welt.gemerkt('kellertuer-auf')).toBe(false);
    geheHin(s);
    expect(s.welt.gemerkt('kellertuer-auf')).toBe(true);
  });

  it('verliert nichts, wenn zwei Töne im Gehen fallen und zwei danach', () => {
    const { s, auf } = beiDerUhr();
    s.tu({ ziel: 'kellertuer' });
    for (const ton of auf.slice(0, 2)) s.tu({ ton });
    geheHin(s);
    expect(s.welt.kasterl.toene).toEqual(auf.slice(0, 2));
    for (const ton of auf.slice(2)) s.tu({ ton });
    s.fertig();
    expect(s.welt.gemerkt('kellertuer-auf')).toBe(true);
  });

  it('nimmt auch angefangene Töne mit auf den Weg', () => {
    const { s, auf } = beiDerUhr();
    for (const ton of auf.slice(0, 2)) s.tu({ ton });
    s.tu({ ziel: 'kellertuer' });
    geheHin(s);
    for (const ton of auf.slice(2)) s.tu({ ton });
    s.fertig();
    expect(s.welt.gemerkt('kellertuer-auf')).toBe(true);
  });

  it('gilt nicht mehr, wenn man selber weggeht', () => {
    const { s, auf } = beiDerUhr();
    s.tu({ ziel: 'kellertuer' });
    for (const ton of auf) s.tu({ ton });
    s.tu({ gehe: 1 });
    expect(s.welt.kasterl.toene).toEqual([]);
    geheHin(s);
    expect(s.welt.gemerkt('kellertuer-auf')).toBe(false);
  });
});

describe('Beim Aufschlagen des Hefts', () => {
  it('verschwindet der Spruch, und was nebenher geredet wird, wartet', () => {
    const s = new Testspieler('brownie');
    s.bisZumHeft();
    // Der wache Käfer redet von selbst immer wieder.
    s.brownieKaeferAuf();
    s.welt.sprich('brownie', 'DER NÄCHSTE.');
    s.tu({ heft: true });
    expect(s.welt.heft.offen).toBe(true);
    expect(s.welt.blase).toBeUndefined();
    const vorher = s.gesagt.length;
    s.warte(20);
    expect(s.gesagt.length).toBe(vorher);
    s.tu({ heft: true });
    s.warte(20);
    expect(s.gesagt.length).toBeGreaterThan(vorher);
  });
});
