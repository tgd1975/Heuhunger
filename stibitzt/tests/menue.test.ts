import { describe, expect, test } from 'vitest';
import griffe from '../daten/griffe.json';
import menue from '../daten/menue.json';
import texte from '../daten/texte.json';
import { textbreite } from '../../gemeinsam/schrift/schrift';
import { type Feld, nachbar, plane, type Richtung } from '../src/oberflaeche/menueplan';

const ALLE = [...menue.links, ...menue.rechts, menue.breit];

test('jede gebaute Spielart hat ihren Platz im Menü, mehr zeigt es nicht', () => {
  expect(plane(griffe).felder.map((f) => f.kennung).sort()).toEqual([...griffe].sort());
  expect(plane([...griffe, 'coup']).felder.map((f) => f.kennung).sort()).toEqual([...ALLE].sort());
});

test.each([['was gebaut ist', griffe], ['allen sieben', ALLE]])('mit %s bleibt das Brett über der Hinweiszeile und nichts überlappt', (_, gebaut) => {
  const { y, hoehe, felder } = plane(gebaut);
  expect(y).toBeGreaterThanOrEqual(34);
  expect(y + hoehe).toBeLessThanOrEqual(menue.masse.bisY);
  const trifft = (a: Feld, b: Feld): boolean => a.x < b.x + b.b && b.x < a.x + a.b && a.y < b.y + b.h && b.y < a.y + a.h;
  for (const [i, a] of felder.entries()) {
    expect(a.x + a.b).toBeLessThanOrEqual(menue.masse.breite);
    expect(a.y + a.h).toBeLessThanOrEqual(hoehe);
    expect(felder.slice(i + 1).filter((b) => trifft(a, b))).toEqual([]);
  }
});

test('Name, Text und Bestleistung passen in ihre Spalte', () => {
  const { felder } = plane(ALLE);
  for (const [kennung, { name, text }] of Object.entries(texte.griffe)) {
    const platz = felder.find((f) => f.kennung === kennung)!.b - 12;
    expect(textbreite(name) + 6 + textbreite('BEST 99999')).toBeLessThanOrEqual(platz);
    expect(textbreite(text)).toBeLessThanOrEqual(platz);
  }
});

describe('die Pfeile', () => {
  const plan = plane(ALLE);
  const geh = (von: string, richtung: Richtung): string => plan.felder[nachbar(plan, plan.felder.findIndex((f) => f.kennung === von), richtung)].kennung;

  test('hinauf und hinunter bleiben in der Spalte, unten liegt der breite Eintrag', () => {
    expect(geh('schnappen', 'runter')).toBe('schleichen');
    expect(geh('tragen', 'runter')).toBe('coup');
    expect(geh('kurbeln', 'runter')).toBe('coup');
    expect(geh('coup', 'runter')).toBe('schnappen');
    expect(geh('coup', 'hoch')).toBe('tragen');
    expect(geh('leuchten', 'hoch')).toBe('coup');
  });

  test('seitwärts in die andere Spalte, in derselben Reihe', () => {
    expect(geh('schleichen', 'rechts')).toBe('knacken');
    expect(geh('kurbeln', 'links')).toBe('tragen');
    expect(geh('coup', 'links')).toBe('coup');
  });

  test('man kommt von jedem Eintrag zu jedem', () => {
    for (const gebaut of [griffe, ALLE]) {
      const p = plane(gebaut);
      for (let von = 0; von < p.felder.length; von++) {
        const erreicht = new Set([von]);
        for (const nr of erreicht) for (const r of ['hoch', 'runter', 'links', 'rechts'] as const) erreicht.add(nachbar(p, nr, r));
        expect(erreicht.size).toBe(p.felder.length);
      }
    }
  });
});
