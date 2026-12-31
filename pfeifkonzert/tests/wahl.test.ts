import { describe, expect, it } from 'vitest';
import type { Richtung } from '../../gemeinsam/oberflaeche/Auswahl';
import { bretter, nachbar, type Brett } from '../src/szenen/bretter';
import type { Wer } from '../src/welt/typen';

const RICHTUNGEN: Richtung[] = ['hoch', 'runter', 'links', 'rechts'];
const BEIDE: Wer[] = ['muffin', 'brownie'];

const LAGEN: { name: string; stand: boolean[]; durch: Wer[] }[] = [
  { name: 'kein Stand', stand: [false, false], durch: [] },
  { name: 'nur Muffin', stand: [true, false], durch: [] },
  { name: 'nur Brownie', stand: [false, true], durch: [] },
  { name: 'beide', stand: [true, true], durch: [] },
  { name: 'einer durch', stand: [true, false], durch: ['muffin'] },
  { name: 'beide durch', stand: [true, true], durch: BEIDE },
  { name: 'durch, aber ohne Stand', stand: [false, false], durch: BEIDE },
];

/** Alle Bretter, die man mit Pfeilen oder Steuerkreuz von diesem aus erreicht */
function erreicht(liste: Brett[], von: number): Set<number> {
  const da = new Set([von]);
  const offen = [von];
  while (offen.length) {
    const nr = offen.pop()!;
    for (const r of RICHTUNGEN) {
      const neu = nachbar(liste, nr, r);
      if (!da.has(neu)) {
        da.add(neu);
        offen.push(neu);
      }
    }
  }
  return da;
}

describe('Figurenwahl mit Tastatur und Gamepad', () => {
  for (const { name, stand, durch } of LAGEN) {
    it(`${name}: von jedem Brett kommt man zu jedem`, () => {
      const liste = bretter(stand, durch, true);
      for (let von = 0; von < liste.length; von++) expect(erreicht(liste, von).size, `von ${liste[von].art} ${liste[von].wer ?? ''}`).toBe(liste.length);
    });
  }

  it('ALLES AUF ANFANG gibt es, sobald irgendetwas gemerkt ist', () => {
    const hat = (stand: boolean[], durch: Wer[]): boolean => bretter(stand, durch, true).some((b) => b.art === 'alles');
    expect(hat([false, false], [])).toBe(false);
    expect(hat([true, false], [])).toBe(true);
    expect(hat([false, false], ['muffin'])).toBe(true);
    expect(hat([false, false], BEIDE)).toBe(true);
  });

});
