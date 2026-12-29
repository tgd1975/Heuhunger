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

const namen = (liste: { name: string; punkte: number }[]): string[] => liste.map((e) => `${e.name} ${e.punkte}`);

test('die Bestenliste hat fünf Plätze, bei Gleichstand bleibt der Ältere vorn', async () => {
  const speicher = new Map<string, string>();
  const s = await oeffne(speicher);
  const eintragen = (name: string, punkte: number): number => s.merkeEintrag('muffin', 'montag', { name, punkte });
  expect([eintragen('A', 500), eintragen('B', 800), eintragen('C', 500), eintragen('D', 100), eintragen('E', 300)]).toEqual([1, 1, 3, 4, 4]);
  expect(namen(s.liste('muffin', 'montag'))).toEqual(['B 800', 'A 500', 'C 500', 'E 300', 'D 100']);
  // Gleich viel wie der Fünfte oder weniger reicht nicht.
  expect([eintragen('F', 100), eintragen('G', 50)]).toEqual([0, 0]);
  expect(eintragen('H', 600)).toBe(2);
  expect(namen(s.liste('muffin', 'montag'))).toEqual(['B 800', 'H 600', 'A 500', 'C 500', 'E 300']);
  expect(namen((await oeffne(speicher)).liste('muffin', 'montag'))).toEqual(namen(s.liste('muffin', 'montag')));
});

test('mit 0 Punkten kommt man in keine Liste, mit einem schon', async () => {
  const s = await oeffne();
  expect(s.merkeEintrag('brownie', 'montag', { name: 'A', punkte: 0 })).toBe(0);
  expect(s.liste('brownie', 'montag')).toEqual([]);
  expect(s.merkeEintrag('brownie', 'montag', { name: 'A', punkte: 1 })).toBe(1);
});

test('jede Figur und das Miteinander haben ihre eigenen Listen und Namen', async () => {
  const speicher = new Map<string, string>();
  const s = await oeffne(speicher);
  expect([s.letzterName('muffin'), s.letzterName('miteinander')]).toEqual(['', '']);
  s.merkeEintrag('muffin', 'montag', { name: '???', punkte: 100 });
  s.merkeName('muffin', 'MIRA');
  s.benenneUm('muffin', 'montag', 1, 'MIRA');
  s.merkeName('miteinander', 'DIE ZWEI');
  const neu = await oeffne(speicher);
  expect([neu.letzterName('muffin'), neu.letzterName('brownie'), neu.letzterName('miteinander')]).toEqual(['MIRA', 'MIRA', 'DIE ZWEI']);
  expect(namen(neu.liste('muffin', 'montag'))).toEqual(['MIRA 100']);
  expect([neu.liste('brownie', 'montag'), neu.liste('miteinander', 'montag')]).toEqual([[], []]);
});

test('„Alle Tage“ zählt je Name das beste Ergebnis jedes Tags zusammen', async () => {
  const s = await oeffne();
  const eintragen = (tag: string, name: string, punkte: number): number => s.merkeEintrag('muffin', tag, { name, punkte });
  eintragen('montag', 'A', 500);
  eintragen('montag', 'A', 300);
  eintragen('dienstag', 'A', 200);
  eintragen('dienstag', 'B', 900);
  s.merkeEintrag('brownie', 'montag', { name: 'B', punkte: 5000 });
  expect(namen(s.gesamt('muffin'))).toEqual(['B 900', 'A 700']);
  ['C', 'D', 'E', 'F'].forEach((n, i) => eintragen('sonntagmittag', n, 1000 + i));
  expect(s.gesamt('muffin')).toHaveLength(5);
});

test('ein Stand von 0.9.0 lädt, die Listen beginnen leer, Bestleistungen und Urteile bleiben', async () => {
  const speicher = version090({ montag: 'nagut' }, { montag: 900 });
  const s = await oeffne(speicher);
  expect([s.liste('muffin', 'montag'), s.gesamt('muffin'), s.letzterName('muffin')]).toEqual([[], [], '']);
  s.merkeEintrag('muffin', 'montag', { name: 'A', punkte: 10 });
  const neu = await oeffne(speicher);
  expect([neu.bestleistung('muffin', 'montag'), neu.bestesUrteil('muffin', 'montag'), neu.sitzordnung()[0]]).toEqual([900, 'nagut', 'muffin']);
  expect(namen(neu.liste('muffin', 'montag'))).toEqual(['A 10']);
});

test('eine kaputte Liste gilt als leer', async () => {
  const s = await oeffne(new Map([['saustall', JSON.stringify({ listen: { muffin: { montag: 'nix' } } })]]));
  expect(s.liste('muffin', 'montag')).toEqual([]);
  expect(s.merkeEintrag('muffin', 'montag', { name: 'A', punkte: 10 })).toBe(1);
});

test('beschädigte Einträge fallen heraus, die anderen bleiben', async () => {
  const montag = [null, { name: 'A', punkte: 30 }, { name: 'B' }, { punkte: 5 }, 'nix', { name: 'C', punkte: 10 }];
  const s = await oeffne(new Map([['saustall', JSON.stringify({ listen: { muffin: { montag } } })]]));
  expect(s.gesamt('muffin').map((e) => e.name)).toEqual(['A', 'C']);
  expect(s.merkeEintrag('muffin', 'montag', { name: 'D', punkte: 20 })).toBe(2);
  s.benenneUm('muffin', 'montag', 2, 'E');
  expect(s.liste('muffin', 'montag').map((e) => e.name)).toEqual(['A', 'E', 'C']);
});

test('die Punkte der Woche sind die Bestleistungen aller Tage zusammen', async () => {
  const s = await oeffne();
  s.merkeTag('muffin', 'montag', 500, 'nagut');
  s.merkeTag('muffin', 'montag', 200, 'nagut');
  s.merkeTag('muffin', 'sonntagmittag', 1500, 'nagut');
  expect([s.wochensumme('muffin'), s.wochensumme('miteinander')]).toEqual([2000, 0]);
});
