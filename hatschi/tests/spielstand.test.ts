import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { LEVEL } from '../src/leveldaten';
import { gesamtliste, platzFuer, trageEin } from '../../gemeinsam/rangliste';

/** Lädt den Spielstand frisch, als hätte jemand die Seite geöffnet. */
async function oeffne(gespeichert: object): Promise<typeof import('../src/spielstand')> {
  const speicher = new Map([['hatschi', JSON.stringify(gespeichert)]]);
  vi.resetModules();
  vi.stubGlobal('location', { pathname: '/hatschi/' });
  vi.stubGlobal('localStorage', { getItem: (k: string) => speicher.get(k) ?? null, setItem: (k: string, v: string) => void speicher.set(k, v) });
  return import('../src/spielstand');
}

beforeEach(() => vi.unstubAllGlobals());
afterEach(() => vi.unstubAllGlobals());

describe('Spielstände der Probe', () => {
  test('mitten im Lauf: Punkte und Level bleiben', async () => {
    const s = await oeffne({ laeufe: { muffin: { level: 'streich', punkte: { muffin: 1200 } } }, best: {}, vorspann: true, hinweise: ['nieser'] });
    expect(s.weiterBei('muffin')).toBe(2);
    expect(s.offenBis('muffin')).toBe(2);
    expect(s.punkteBisher('muffin').muffin).toBe(1200);
    expect(s.hinweisErledigt('nieser')).toBe(true);
    expect(s.offenBis('brownie')).toBe(0);
  });

  test('durchgespielt: Bestleistung bleibt, und Level 4 steht offen', async () => {
    const s = await oeffne({ laeufe: {}, best: { zuzweit: 2350 }, vorspann: true });
    expect(s.bestleistung('zuzweit')).toBe(2350);
    expect(s.offenBis('zuzweit')).toBe(3);
  });
});

describe('Fortschritt', () => {
  test('nach dem letzten Level geht es weiter, sobald es neue gibt', async () => {
    const letztes = LEVEL.length - 1;
    const s = await oeffne({});
    s.merkeGeschafft('brownie', letztes, { brownie: 9000 }, 'H');
    expect(s.geschafftBis('brownie')).toBe(LEVEL.length);
    expect(s.weiterBei('brownie')).toBe(0);
    expect(s.bestleistung('brownie')).toBe(9000);
  });

  test('ein altes Level noch einmal zu spielen, kostet den Lauf nicht', async () => {
    const s = await oeffne({});
    s.merkeGeschafft('muffin', 4, { muffin: 5000 }, 'HE');
    s.merkeGeschafft('muffin', 0, { muffin: 400 }, '');
    expect(s.weiterBei('muffin')).toBe(5);
    expect(s.punkteBisher('muffin').muffin).toBe(5000);
    expect(s.buchstabenBisher('muffin')).toBe('HE');
  });

  test('Einträge und Namen bleiben je Durchgang getrennt', async () => {
    const s = await oeffne({});
    s.merkeEintrag('muffin', 'nieser', { name: '???', punkte: 500 });
    s.benenneUm('muffin', 'nieser', 1, 'MIMI');
    s.merkeName('muffin', 'MIMI');
    expect(s.liste('muffin', 'nieser')).toEqual([{ name: 'MIMI', punkte: 500 }]);
    expect(s.liste('zuzweit', 'nieser')).toEqual([]);
    expect([s.letzterName('brownie'), s.letzterName('zuzweit')]).toEqual(['MIMI', '']);
  });
});

describe('Bestenliste', () => {
  const liste = [500, 400, 300, 200, 100].map((punkte) => ({ name: 'A', punkte }));

  test('fünf Plätze, bei Gleichstand bleibt der Ältere vorn', () => {
    expect(platzFuer(liste, 450, 5)).toBe(2);
    expect(platzFuer(liste, 400, 5)).toBe(3);
    expect(platzFuer(liste, 100, 5)).toBe(0);
    expect(platzFuer([], 0, 5)).toBe(0);
    expect(trageEin(liste, { name: 'B', punkte: 450 }, 5).map((e) => e.punkte)).toEqual([500, 450, 400, 300, 200]);
  });

  test('die Gesamtliste zählt je Name das Beste aus jedem Level', () => {
    const gesamt = gesamtliste({ a: [{ name: 'A', punkte: 5 }, { name: 'A', punkte: 3 }, { name: 'B', punkte: 4 }], b: [{ name: 'B', punkte: 4 }] }, 5);
    expect(gesamt).toEqual([{ name: 'B', punkte: 8 }, { name: 'A', punkte: 5 }]);
  });
});
