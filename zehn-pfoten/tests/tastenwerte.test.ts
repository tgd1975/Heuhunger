import { describe, expect, it } from 'vitest';
import { gewicht, merke, merkeZeichen, stufe, waehleTaste, wortgewicht, type Tastenwerte } from '../src/uebung/tastenwerte';
import { zufallsfolge } from './hilfen';

function geuebt(ms: number, fehler: boolean, male = 10): Tastenwerte {
  const alle: Tastenwerte = {};
  for (let i = 0; i < male; i++) merke(alle, 'x', ms, fehler);
  return alle;
}

describe('Schwache Tasten', () => {
  it('wiegen mehr, wenn sie oft danebengehen oder langsam sind', () => {
    const sicher = gewicht(geuebt(600, false).x);
    expect(gewicht(geuebt(600, true).x)).toBeGreaterThan(sicher * 3);
    expect(gewicht(geuebt(3000, false).x)).toBeGreaterThan(sicher * 2);
    expect(gewicht(undefined)).toBeGreaterThan(sicher);
  });

  it('kommen deutlich öfter, aber nie zweimal hintereinander', () => {
    const alle: Tastenwerte = {};
    for (const t of 'fjdk') for (let i = 0; i < 8; i++) merke(alle, t, 600, t === 'd');
    const zufall = zufallsfolge(3);
    const zahl: Record<string, number> = { f: 0, j: 0, d: 0, k: 0 };
    let zuletzt: string | undefined;
    for (let i = 0; i < 1000; i++) {
      const t = waehleTaste(['f', 'j', 'd', 'k'], alle, zufall, zuletzt);
      expect(t).not.toBe(zuletzt);
      zahl[t] += 1;
      zuletzt = t;
    }
    expect(zahl.d).toBeGreaterThan(zahl.f * 1.4);
    expect(zahl.f).toBeGreaterThan(100);
  });

  it('eine einzige Taste darf sich wiederholen', () => {
    expect(waehleTaste(['f'], {}, zufallsfolge(), 'f')).toBe('f');
  });

  it('erholen sich, wenn es wieder klappt', () => {
    const alle = geuebt(600, true);
    const vorher = gewicht(alle.x);
    for (let i = 0; i < 8; i++) merke(alle, 'x', 600, false);
    expect(gewicht(alle.x)).toBeLessThan(vorher / 2);
  });

  it('machen ein Wort wichtiger', () => {
    const alle: Tastenwerte = {};
    for (const t of 'heus') for (let i = 0; i < 8; i++) merke(alle, t, 600, t === 's');
    expect(wortgewicht('See', alle)).toBeGreaterThan(wortgewicht('Heu', alle));
  });
});

describe('Stufen', () => {
  it('grün wird eine Taste erst, wenn sie oft und schnell gefunden wird', () => {
    expect(stufe(undefined)).toBe('frei');
    expect(stufe(geuebt(700, false, 2).x)).toBe('frei');
    expect(stufe(geuebt(3000, false).x)).toBe('kennt');
    expect(stufe(geuebt(700, false).x)).toBe('gut');
    expect(stufe(geuebt(700, true).x)).toBe('frei');
  });

  it('Großbuchstaben zählen nur mit Umschalttaste für diese mit', () => {
    const alle: Tastenwerte = {};
    merkeZeichen(alle, 'H', 500, false, false);
    expect(Object.keys(alle)).toEqual(['h']);
    merkeZeichen(alle, 'H', 500, false, true);
    merkeZeichen(alle, ' ', 500, false, true);
    expect(Object.keys(alle)).toEqual(['h', 'umschalt', ' ']);
  });
});
