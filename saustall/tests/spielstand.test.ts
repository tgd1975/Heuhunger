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

test('Miteinander hat seinen eigenen Fortschritt, und ein alter Stand geht weiter', async () => {
  const alt = { best: { muffin: { montag: 700 } }, urteile: { muffin: { montag: 'nagut' } }, hinweise: ['liegt'], links: 'brownie' };
  const speicher = new Map([['saustall', JSON.stringify(alt)]]);
  const s = await oeffne(speicher);
  expect([s.bestleistung('muffin', 'montag'), s.offen('muffin', 1), s.offen('miteinander', 1)]).toEqual([700, true, false]);
  expect(s.merkeTag('miteinander', 'montag', 900, 'nagut')).toBe(true);
  expect([s.offen('miteinander', 1), s.offen('brownie', 1)]).toEqual([true, false]);
  const neu = await oeffne(speicher);
  expect([neu.bestleistung('miteinander', 'montag'), neu.bestesUrteil('miteinander', 'montag'), neu.bestleistung('muffin', 'montag')]).toEqual([900, 'nagut', 700]);
  expect(neu.sitzordnung()).toEqual(['brownie', 'muffin']);
});

/** So hat die veröffentlichte Version 0.9.0 gespeichert: nur Montag, Dienstag und Donnerstag. */
const version090 = (urteile: Record<string, string>, best: Record<string, number>): Map<string, string> =>
  new Map([['saustall', JSON.stringify({ best: { muffin: best }, urteile: { muffin: urteile }, hinweise: ['montag'], links: 'muffin' })]]);
/** Nummern in der heutigen Reihenfolge */
const [MITTWOCH, DONNERSTAG, FREITAG] = [2, 3, 4];

test('wer den Donnerstag geschafft hat, behält ihn, der Mittwoch ist neu und offen, der Freitag auch', async () => {
  const s = await oeffne(version090({ montag: 'nagut', dienstag: 'nagut', donnerstag: 'blitzblank' }, { montag: 900, dienstag: 800, donnerstag: 700 }));
  expect([MITTWOCH, DONNERSTAG, FREITAG].map((nr) => s.offen('muffin', nr))).toEqual([true, true, true]);
  expect([s.bestleistung('muffin', 'donnerstag'), s.bestesUrteil('muffin', 'mittwoch')]).toEqual([700, undefined]);
});

test('wer am Donnerstag alles unters Bett gestopft hat, hat 0 Punkte, aber geschafft ist geschafft', async () => {
  const s = await oeffne(version090({ montag: 'nagut', dienstag: 'nagut', donnerstag: 'blitzblank' }, { montag: 900, dienstag: 800 }));
  expect([MITTWOCH, DONNERSTAG, FREITAG].map((nr) => s.offen('muffin', nr))).toEqual([true, true, true]);
});

test('wer den Donnerstag nur mit Punkten gespielt hat, behält ihn, der Freitag bleibt zu', async () => {
  const s = await oeffne(version090({ montag: 'nagut', dienstag: 'nagut' }, { montag: 900, dienstag: 800, donnerstag: 150 }));
  expect([MITTWOCH, DONNERSTAG, FREITAG].map((nr) => s.offen('muffin', nr))).toEqual([true, true, false]);
  // Für die andere Figur gilt das nicht.
  expect(s.offen('brownie', DONNERSTAG)).toBe(false);
});

test('wer den Donnerstag noch nie gespielt hat, kommt über den Mittwoch hin', async () => {
  const s = await oeffne(version090({ montag: 'nagut', dienstag: 'nagut' }, { montag: 900, dienstag: 800 }));
  expect([MITTWOCH, DONNERSTAG].map((nr) => s.offen('muffin', nr))).toEqual([true, false]);
  s.merkeTag('muffin', 'mittwoch', 500, 'nagut');
  expect(s.offen('muffin', DONNERSTAG)).toBe(true);
});
