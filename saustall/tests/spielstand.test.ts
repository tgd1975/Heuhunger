import { afterEach, expect, test, vi } from 'vitest';

/** Lädt den Spielstand frisch, als hätte jemand die Seite geöffnet. */
async function oeffne(speicher = new Map<string, string>()): Promise<typeof import('../src/spielstand')> {
  vi.resetModules();
  vi.stubGlobal('location', { pathname: '/saustall/' });
  vi.stubGlobal('localStorage', { getItem: (k: string) => speicher.get(k) ?? null, setItem: (k: string, v: string) => void speicher.set(k, v) });
  return import('../src/spielstand');
}

afterEach(() => vi.unstubAllGlobals());

test('ab NA GUT geht der nächste Tag auf, und nur für diese Figur', async () => {
  const s = await oeffne();
  expect([s.offen('muffin', 0), s.offen('muffin', 1)]).toEqual([true, false]);
  s.merkeTag('muffin', 'montag', 300, 'saustall');
  expect(s.offen('muffin', 1)).toBe(false);
  s.merkeTag('muffin', 'montag', 200, 'nagut');
  expect([s.offen('muffin', 1), s.offen('brownie', 1)]).toEqual([true, false]);
});

test('Schlechteres überschreibt nichts, Punkte und Urteil zählen getrennt', async () => {
  const s = await oeffne();
  expect(s.merkeTag('brownie', 'montag', 500, 'blitzblank')).toBe(true);
  expect(s.merkeTag('brownie', 'montag', 500, 'nagut')).toBe(false);
  expect(s.merkeTag('brownie', 'montag', 900, 'saustall')).toBe(true);
  expect([s.bestleistung('brownie', 'montag'), s.bestesUrteil('brownie', 'montag')]).toEqual([900, 'blitzblank']);
});

test('nach dem Neuladen ist alles noch da', async () => {
  const speicher = new Map<string, string>();
  const vorher = await oeffne(speicher);
  vorher.merkeTag('muffin', 'montag', 700, 'nagut');
  vorher.merkeHinweis('liegt');
  vorher.tauscheSeiten();
  const s = await oeffne(speicher);
  expect(s.bestleistung('muffin', 'montag')).toBe(700);
  expect(s.offen('muffin', 1)).toBe(true);
  expect(s.hinweisErledigt('liegt')).toBe(true);
  expect(s.sitzordnung()).toEqual(['brownie', 'muffin']);
});
