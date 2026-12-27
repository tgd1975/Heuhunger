import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { ladeLevel } from './Spieler';

const lies = (pfad: string) => JSON.parse(readFileSync(new URL(`../daten/${pfad}`, import.meta.url), 'utf8'));
const { zuZweit, tastatur, tonTaste } = lies('belegung.json');
const texte = lies('texte/zuzweit.json');
const schrift = lies('../../gemeinsam/daten/schrift.json').zeichen as Record<string, string[]>;
const reihenfolge = lies('level/reihenfolge.json') as { geschichte: string[]; garten: string[] };
const zuZweitSpielbar = [...reihenfolge.geschichte, ...reihenfolge.garten].map(ladeLevel).filter((l) => l.figuren.length > 1);

function alleTexte(wert: unknown): string[] {
  if (typeof wert === 'string') return [wert];
  return typeof wert === 'object' && wert !== null ? Object.values(wert).flatMap(alleTexte) : [];
}

describe('Tastatur zu zweit', () => {
  const [links, rechts] = [Object.keys(zuZweit.tastenLinks), Object.keys(zuZweit.tastenRechts)];

  test('die beiden Seiten teilen sich keine Taste', () => {
    expect(links.filter((c) => rechts.includes(c))).toEqual([]);
  });

  test('keine Spieltaste öffnet das Menü oder schaltet den Ton', () => {
    for (const code of [...links, ...rechts]) {
      expect(code).not.toBe(tonTaste);
      expect(tastatur[code] ?? []).not.toContain('pause');
    }
  });

  test('jeder Platz kann alles, was man im Spiel braucht', () => {
    const { tasten, stick } = zuZweit.gamepad;
    for (const belegt of [zuZweit.tastenLinks, zuZweit.tastenRechts, { ...tasten, ...stick }]) {
      const kann = new Set(Object.values(belegt).flat());
      expect([...kann].sort()).toEqual(['fressen', 'hoch', 'links', 'pfiff', 'rechts', 'runter', 'sinn', 'sprung']);
    }
  });
});

test('Hinweise zu zweit nennen nur Tasten, die es dort gibt', () => {
  const namen = Object.values(zuZweit.namen as Record<string, Record<string, string>>);
  for (const level of zuZweitSpielbar) {
    for (const h of level.hilfe ?? []) {
      const text = h.zuZweit ?? h.text;
      for (const [, name] of text.matchAll(/\{(\w+)\}/g)) {
        for (const platz of namen) expect(platz, `${level.id}: ${text}`).toHaveProperty(name);
      }
    }
  }
});

test('Texte zu zweit enthalten nur Zeichen der Pixelschrift', () => {
  const hilfe = zuZweitSpielbar.flatMap((l) => (l.hilfe ?? []).map((h) => h.zuZweit ?? ''));
  for (const text of [...alleTexte({ ...texte, eigen: texte.eigen }), ...alleTexte(zuZweit.namen), ...hilfe]) {
    if (/^[a-z]+$/.test(text)) continue; // Kennungen in der Legende
    expect([...text.replace(/\{\w+\}/g, '')].filter((z) => !(z in schrift)), text).toEqual([]);
  }
});
