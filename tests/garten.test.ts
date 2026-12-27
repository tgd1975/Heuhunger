import { expect, test } from 'vitest';
import type { Leveldaten } from '../src/welt/typen';
import { Spieler } from './Spieler';

const beet = (pflanzen: string): Leveldaten => ({
  id: 'beet', welt: 'garten', figuren: ['brownie', 'muffin'], mut: 20, zeit: 30,
  karte: ['#'.padEnd(29, '.') + '#', `#HB.M.${pflanzen}`.padEnd(29, '.') + '#', '#'.repeat(30)],
});

test('Gänseblümchen und Löwenzahn bringen Punkte', () => {
  const s = new Spieler(beet('*.*.l'));
  s.geh(12, { mit: ['fressen'] });
  expect(s.welt.punkte).toBe(5);
});

test('Drei Mal Klee macht kugelrund und langsam', () => {
  const s = new Spieler(beet('kkkk'));
  s.geh(8.5, { mit: ['fressen'] });
  expect(s.gemeldet).toContain('kugelrund:brownie');
  expect(s.welt.hole('brownie')!.rund).toBeGreaterThan(0);
});

test('Lorbeer kostet die halbe Ernte', () => {
  const s = new Spieler(beet('l.l...X'));
  s.duldet = 1;
  s.bis((w) => w.erwischt > 0, ['rechts', 'fressen']);
  expect(s.welt.punkte).toBe(3);
  expect(s.gemeldet).toContain('bauchweh:brownie');
});

test('Brownie riecht den Lorbeer vorher', () => {
  const s = new Spieler(beet('k.X.k'));
  s.sinn();
  expect(s.welt.gerochen.map((g) => g.art)).toEqual(['gift']);
});

test.each(['wiese', 'kleehang', 'lorbeerhecke'])('%s endet nach der Zeit', (id) => {
  const s = new Spieler(id);
  s.duldet = 99;
  s.warte(s.welt.level.zeit! + 1);
  expect(s.welt.fertig).toBe(true);
});
