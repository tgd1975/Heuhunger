import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { levelpunkte } from '../src/punkte';
import { gesamtliste } from '../../gemeinsam/rangliste';
import { Spieler } from './Spieler';

const lies = (pfad: string) => JSON.parse(readFileSync(new URL(`../daten/${pfad}`, import.meta.url), 'utf8'));
const { geschichte, garten } = lies('level/reihenfolge.json') as { geschichte: string[]; garten: string[] };

test('Jedes Level der Geschichte hat eine Sollzeit', () => {
  const soll = lies('punkte.json').zeit.sollSekunden;
  expect(Object.keys(soll).sort()).toEqual([...geschichte].sort());
});

test('Sammeln, Vorsicht und Tempo bringen Punkte', () => {
  const s = new Spieler('1-1');
  const anfang = levelpunkte(s.welt);
  expect(anfang).toEqual({ gesammelt: 0, unerwischt: 100, zeit: 60, summe: 160 });
  s.welt.funde.find((d) => d.art === 'leckerli')!.weg = true;
  s.welt.funde.find((d) => d.art === 'salat')!.weg = true;
  s.welt.erwischt = 1;
  s.welt.zeit = 1000;
  expect(levelpunkte(s.welt)).toEqual({ gesammelt: 60, unerwischt: 0, zeit: 0, summe: 60 });
});

test('Die Gesamtliste zählt je Name nur das beste Ergebnis pro Level', () => {
  const rekorde = {
    '1-1': [{ name: 'ANNA', punkte: 300 }, { name: 'ANNA', punkte: 200 }, { name: 'BEN', punkte: 100 }],
    wiese: [{ name: 'BEN', punkte: 250 }, { name: 'ANNA', punkte: 10 }],
  };
  expect(gesamtliste(rekorde, 5)).toEqual([{ name: 'BEN', punkte: 350 }, { name: 'ANNA', punkte: 310 }]);
  expect(gesamtliste(rekorde, 1)).toHaveLength(1);
});

test('Jede Welt schaltet mit ihrem letzten Level genau einen Garten frei', () => {
  const beete = lies('garten.json').level as { id: string; nach: string }[];
  expect(beete.map((b) => b.id)).toEqual(garten);
  const letzte = ['1', '2', '3', '4'].map((w) => geschichte.filter((id) => id.startsWith(`${w}-`)).at(-1));
  expect(beete.map((b) => b.nach)).toEqual(letzte);
});

test('Geschichten und Legende enthalten nur Zeichen der Pixelschrift', () => {
  const schrift = lies('../../gemeinsam/daten/schrift.json').zeichen as Record<string, string[]>;
  const geschichten = Object.values(lies('texte/geschichten.json')) as { zeilen: { text: string }[] }[];
  const legende = Object.values(lies('texte/legende.json')).flat(2) as string[];
  for (const text of [...geschichten.flatMap((g) => g.zeilen.map((z) => z.text)), ...legende]) {
    expect([...text.replace(/\{\w+\}/g, '')].filter((z) => !(z in schrift)), text).toEqual([]);
  }
});
