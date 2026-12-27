import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import type { Eingabe } from '../src/welt/typen';
import { ladeLevel, Spieler } from './Spieler';

const lies = (pfad: string) => JSON.parse(readFileSync(new URL(`../daten/${pfad}`, import.meta.url), 'utf8'));
const reihenfolge = lies('level/reihenfolge.json') as { geschichte: string[]; garten: string[] };
const namen = lies('texte/level.json') as Record<string, { name: string; einleitung: string }>;
const schrift = lies('../../gemeinsam/daten/schrift.json').zeichen as Record<string, string[]>;
const alle = [...reihenfolge.geschichte, ...reihenfolge.garten];

test('jede Leveldatei steht in der Reihenfolge', () => {
  const dateien = readdirSync(new URL('../daten/level', import.meta.url)).filter((d) => d !== 'reihenfolge.json');
  expect(dateien.map((d) => d.replace('.json', '')).sort()).toEqual([...alle].sort());
});

/** Kleiner, wiederholbarer Zufall. */
function wuerfel(saat: number): () => number {
  let z = saat;
  return () => {
    z = (z * 1664525 + 1013904223) >>> 0;
    return z / 2 ** 32;
  };
}

describe.each(alle)('%s', (id) => {
  const level = ladeLevel(id);

  test('Daten sind vollständig', () => {
    expect(level.id).toBe(id);
    expect(namen[id].name).toBeTruthy();
    expect(new Set(level.karte.map((z) => z.length)).size, 'alle Zeilen gleich lang').toBe(1);
    if (!level.zeit) expect(level.karte.join('').split('L').length - 1, 'drei Leckerli').toBe(3);
    const zeichen = level.karte.join('');
    for (const [schalter, ziele] of Object.entries(level.verbindungen ?? {})) {
      expect(zeichen, `Schalter ${schalter}`).toContain(schalter);
      for (const z of ziele) expect(zeichen, `Gatter ${z}`).toContain(z);
    }
  });

  test('Texte enthalten nur Zeichen der Pixelschrift', () => {
    const texte = [namen[id].name, namen[id].einleitung, ...(level.texte ?? []).map((t) => t.text), ...(level.hilfe ?? []).map((t) => t.text)];
    for (const text of texte) {
      const fehlt = [...text.replace(/\{\w+\}/g, '')].filter((z) => !(z in schrift));
      expect(fehlt, text).toEqual([]);
    }
  });

  test('übersteht wildes Tastendrücken', () => {
    for (let saat = 1; saat <= 4; saat++) {
      const zufall = wuerfel(saat * 7919);
      const s = new Spieler(level);
      s.duldet = Infinity;
      const tasten = ['links', 'rechts', 'rechts', 'hoch', 'runter', 'sprung', 'sinn', 'fressen'] as const;
      let gedrueckt: Exclude<keyof Eingabe, 'neu'>[] = [];
      for (let i = 0; i < 60 * 60; i++) {
        if (i % 12 === 0) gedrueckt = tasten.filter(() => zufall() < 0.35);
        const neu = (['sprung', 'fressen', 'wechsel', 'pfiff'] as const).filter((n) => zufall() < (n === 'sprung' ? 0.06 : 0.01));
        s.tick(gedrueckt, neu);
        for (const k of [...s.welt.figuren, ...s.welt.brocken.filter((b) => !b.weg)]) {
          if (!(k.x > 8 && k.x + k.b < s.welt.karte.breite * 16 - 8 && k.y > -80 && k.y + k.h <= s.welt.karte.hoehe * 16)) {
            throw s.fehler(`etwas verlässt das Level (Saat ${saat}, Schritt ${i}): ${k.x.toFixed(1)}/${k.y.toFixed(1)}`);
          }
        }
      }
    }
  });
});
