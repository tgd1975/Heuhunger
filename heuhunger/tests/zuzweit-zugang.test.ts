import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import type { Platz } from '../src/eingabe/plaetze';

/** Was zu zweit wann offen ist und wohin es weitergeht. Der Spielstand braucht dafür einen Browser, hier steht ein Ersatz. */

const quelle = { geraet: 'tastatur', gehalten: new Set(), aktualisiere: () => undefined, nimmFrische: () => [] };
const platz = { name: '', quelle } as unknown as Platz;

async function lade() {
  const [leveldaten, zugang, spielstand, runde] = await Promise.all([
    import('../src/leveldaten'), import('../src/zugang'), import('../src/spielstand'), import('../src/runde'),
  ]);
  return { ...leveldaten, ...zugang, ...spielstand, ...runde };
}

let m: Awaited<ReturnType<typeof lade>>;

beforeAll(async () => {
  vi.stubGlobal('location', { pathname: '/heuhunger/' });
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
  vi.stubGlobal('window', { matchMedia: () => ({ matches: false }), addEventListener: () => undefined });
  m = await lade();
});

afterEach(() => {
  m.beendeRunde();
  m.stand.geschafft = [];
});

const zuZweit = (): void => void m.beginneRunde({ muffin: platz, brownie: platz });

test('Zu zweit gehen die eigenen Level der Reihe nach auf, 2-1 und die Wiese sind immer offen', () => {
  m.stand.geschafft = ['1-1', '1-2', '1-3', '1-4'];
  zuZweit();
  expect(['z1-1', 'z1-2', 'z1-3', 'z1-4', '2-1', 'wiese'].map(m.istZugaenglich)).toEqual([true, false, false, false, true, true]);
  m.stand.geschafft.push('z1-1');
  expect(['z1-1', 'z1-2', 'z1-3'].map(m.istZugaenglich)).toEqual([true, true, false]);
});

test('Allein bleibt alles, wie es war', () => {
  m.stand.geschafft = ['z1-1', 'z1-2'];
  expect(['1-1', '1-2', '1-3', '2-1'].map(m.istZugaenglich)).toEqual([true, false, false, false]);
  expect(m.imModus('z1-3')).toBe('1-3');
  expect(m.naechstes('1-1', false)).toBe('1-2');
  expect(m.naechstes('4-4', false)).toBeUndefined();
});

test('Zu zweit führt der Weg durch die eigenen Level und dann nach 2-1', () => {
  zuZweit();
  const weg = ['1-1', '1-2', '1-3', '1-4', '2-1'].map(m.imModus);
  expect(weg).toEqual(['z1-1', 'z1-2', 'z1-3', 'z1-4', '2-1']);
  weg.slice(0, -1).forEach((id, i) => expect(m.naechstes(id, true)).toBe(weg[i + 1]));
  expect(weg.map(m.platzVon)).toEqual(['1-1', '1-2', '1-3', '1-4', '2-1']);
});

test('Das letzte eigene Level öffnet denselben Garten wie 1-4', () => {
  expect(m.gartenNach('z1-4')).toBe('wiese');
  expect(m.gartenNach('z1-3')).toBeUndefined();
  m.stand.geschafft = ['z1-4'];
  expect(m.istLevelFrei('wiese')).toBe(true);
});

test('Die Karte zeigt zu zweit auf das nächste eigene Level, bis alle geschafft sind', () => {
  expect(m.naechstesOffeneZuZweit()).toBeUndefined();
  zuZweit();
  expect(m.naechstesOffeneZuZweit()).toBe('z1-1');
  m.stand.geschafft = ['z1-1'];
  expect(m.naechstesOffeneZuZweit()).toBe('z1-2');
  m.stand.geschafft = [...m.nurZuZweit];
  expect(m.naechstesOffeneZuZweit()).toBeUndefined();
});
