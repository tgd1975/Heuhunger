import { describe, expect, it } from 'vitest';
import HINWEISE from '../daten/hinweise.json';
import WERTE from '../daten/werte.json';
import { Testspieler } from './Testspieler';

describe('Hinweise', () => {
  it('kommen auch, wenn ein angefangener Ton im Kasterl liegen bleibt', () => {
    const s = new Testspieler('muffin');
    s.bisZumHeft();
    s.tu({ ton: 0 });
    expect(s.welt.kasterl.toene).toEqual([0]);
    s.warte(WERTE.hinweise.sekunden + 15);
    expect(s.gesagt).toContain(HINWEISE.kellertuer.muffin[0]);
    // Der Ton bleibt trotzdem stehen.
    expect(s.welt.kasterl.toene).toEqual([0]);
  });
});
