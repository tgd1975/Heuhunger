import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import type { Leveldaten } from '../src/welt/typen';
import { Paar } from './Paar';
import { ladeZuZweit } from './zuzweit-level';

/** Die eigenen Level zu zweit: Daten und Regeln, die nur dort gelten. */

const lies = (pfad: string) => JSON.parse(readFileSync(new URL(`../daten/${pfad}`, import.meta.url), 'utf8'));
const statt = lies('zuzweit.json').statt as Record<string, string>;
const { geschichte } = lies('level/reihenfolge.json') as { geschichte: string[] };
const namen = lies('texte/level.json') as Record<string, { name: string; einleitung: string }>;
const schrift = lies('../../gemeinsam/daten/schrift.json').zeichen as Record<string, string[]>;
const tasten = Object.values(lies('belegung.json').zuZweit.namen as Record<string, Record<string, string>>);
const alle = Object.values(statt);

test('Jede Datei steht für ein Level der Geschichte, der Reihe nach', () => {
  const dateien = readdirSync(new URL('../daten/level-zuzweit', import.meta.url)).map((d) => d.replace('.json', ''));
  expect(dateien.sort()).toEqual([...alle].sort());
  expect(Object.keys(statt)).toEqual(geschichte.slice(0, alle.length));
  // Eine eigene Kennung, sonst gerieten Fortschritt und Rekorde des Alleinspiels durcheinander.
  expect(alle.filter((id) => geschichte.includes(id))).toEqual([]);
});

test('Jedes hat eine Sollzeit', () => {
  expect(Object.keys(lies('punkte.json').zeit.sollSekundenZuZweit)).toEqual(alle);
});

describe.each(alle)('%s', (id) => {
  const level = ladeZuZweit(id);
  const zeichen = level.karte.join('');
  const anzahl = (z: string): number => zeichen.split(z).length - 1;

  test('Daten sind vollständig', () => {
    expect(level.id).toBe(id);
    expect(level.figuren).toHaveLength(2);
    expect(namen[id].name).toBeTruthy();
    expect(new Set(level.karte.map((z) => z.length)).size, 'alle Zeilen gleich lang').toBe(1);
    expect(anzahl('L'), 'drei Leckerli').toBe(3);
    expect(anzahl('Z'), 'für jede Figur ein Heu').toBe(2);
    expect(anzahl('o'), 'Salat').toBeGreaterThan(5);
  });

  test('Jedes Gatter hat einen Schalter und rastet ein, damit niemand ausgesperrt wird', () => {
    const ziffern = [...new Set(zeichen.match(/[1-4]/g))].sort();
    expect(Object.values(level.verbindungen!).flat().sort()).toEqual(ziffern);
    expect([...level.rastet!].sort()).toEqual(ziffern);
    for (const schalter of Object.keys(level.verbindungen!)) expect(zeichen).toContain(schalter);
  });

  test('Texte passen: Zeichen, Tasten und Länge', () => {
    const hilfe = (level.hilfe ?? []).flatMap((h) => [h.text, h.zuZweit ?? '']);
    for (const text of [namen[id].name, namen[id].einleitung, ...level.texte!.map((t) => t.text), ...hilfe]) {
      expect([...text.replace(/\{\w+\}/g, '')].filter((z) => !(z in schrift)), text).toEqual([]);
    }
    for (const h of level.hilfe!) {
      for (const [, name] of (h.zuZweit ?? h.text).matchAll(/\{(\w+)\}/g)) for (const platz of tasten) expect(platz, h.text).toHaveProperty(name);
      // Im geteilten Bild stehen mehr als drei Zeilen vor Brownies Schnauze.
      expect(h.text.length, h.text).toBeLessThanOrEqual(50);
    }
  });
});

// --- Regeln für getrennte Wege -------------------------------------------------------

const probe = (karte: string[], mehr: Partial<Leveldaten> = {}): Paar =>
  new Paar({ id: 'probe', welt: 'gehege', figuren: ['muffin', 'brownie'], mut: 40, karte, ...mehr });

test('Zwei Heuhaufen: Fertig ist es erst, wenn jede Figur bei einem ist', () => {
  const p = probe(['#..............#', '#.B......Z.....#', '################', '#.M......Z.....#', '################']);
  p.halte(['rechts'], [], 1.6);
  expect(p.welt.fertig).toBe(false);
  p.halte([], ['rechts'], 1.4);
  expect(p.welt.fertig).toBe(true);
});

test('Ein Gatter, das einrastet, bleibt offen, sobald jemand hindurch ist, vorher nicht', () => {
  const karte = ['#......1.......#', '#.B....1.......#', '################', '#.M..a.........#', '################'];
  const p = probe(karte, { verbindungen: { a: ['1'] }, rastet: ['1'] });
  p.halte(['rechts'], [], 0.6).halte([], [], 0.5);
  expect(p.welt.gatter[0].offen).toBe(1);
  p.halte(['links'], [], 0.6).halte([], [], 0.5);
  expect(p.welt.gatter[0].offen).toBe(0);
  p.halte(['rechts'], ['rechts'], 0.6).halte([], ['rechts'], 1.2).halte(['links'], [], 1);
  expect(p.an('a')).toBe(false);
  expect(p.welt.gatter[0].offen).toBe(1);
  expect(p.gemeldet.filter((g) => g === 'rastet')).toHaveLength(1);
});

test('Brownie geht über die Grenze nur, solange Muffins Markierungen leuchten', () => {
  const p = probe(['#..............#', '#.B............#', '################', '#.M............#', '################'], { blickNoetig: [7] });
  p.halte([], ['rechts'], 2);
  expect(p.spalte('brownie')).toBeLessThan(7);
  expect(p.gemeldet.filter((g) => g === 'blick_noetig')).toHaveLength(1);
  p.halte(['sinn'], [], 0.6).halte([], ['rechts'], 0.6);
  expect(p.spalte('brownie')).toBeGreaterThan(8);
  // Zurück darf sie jederzeit, auch wenn nichts mehr leuchtet.
  p.halte([], [], 11).halte([], ['links'], 1);
  expect(p.spalte('brownie')).toBeLessThan(6);
});
