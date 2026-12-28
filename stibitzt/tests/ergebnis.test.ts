import { beforeEach, expect, test, vi } from 'vitest';
import type { Ergebnis } from '../src/regeln/auswertung';
import { lobart } from '../src/regeln/spruch';

const RUNDE: Ergebnis = {
  griff: 'tragen', punkte: 500, stuecke: 20, geklirrt: 0, gefiept: 0, vergeigt: 0, entwischt: 0, laengsteSerie: 20, quote: 1, note: 'flott', koennen: 0.5,
};

test('der Spruch passt zur Runde: Kein Mucks heißt auch wirklich keiner', () => {
  expect(lobart(RUNDE, false)).toBe('top');
  expect(lobart({ ...RUNDE, geklirrt: 2, quote: 0.91 }, false)).toBe('gut');
  expect(lobart({ ...RUNDE, gefiept: 1 }, false)).toBe('gut');
  expect(lobart(RUNDE, true)).toBe('rekord');
  expect(lobart({ ...RUNDE, stuecke: 0, quote: 0 }, false)).toBe('nichts');
  expect(lobart({ ...RUNDE, geklirrt: 21, quote: 0.48 }, true)).toBe('laut');
});

beforeEach(() => {
  const ablage = new Map<string, string>();
  vi.resetModules();
  vi.stubGlobal('location', { pathname: '/' });
  vi.stubGlobal('localStorage', { getItem: (k: string) => ablage.get(k) ?? null, setItem: (k: string, w: string) => ablage.set(k, w) });
});

test('nur mehr Punkte sind ein Rekord, Note und Können kommen immer von der letzten Runde', async () => {
  const stand = await import('../src/spielstand');
  expect(stand.merkeRunde(RUNDE)).toBe(true);
  expect(stand.merkeRunde({ ...RUNDE, punkte: 300, note: 'ueben', koennen: 0.2 })).toBe(false);
  expect(stand.bestleistung('tragen')).toBe(500);
  expect(stand.letzteNote('tragen')).toBe('ueben');
  expect(stand.koennen('tragen')).toBe(0.2);
  expect(stand.bestleistung('schnappen')).toBe(0);
});
