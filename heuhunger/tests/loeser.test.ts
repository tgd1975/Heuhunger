import { expect, test } from 'vitest';
import { Welt } from '../src/welt/Welt';
import { loese } from '../suche/Loeser';
import { RATGEBER } from '../suche/rat';
import { daten, ladeLevel } from './Spieler';

/** Der Löser der großen Suche (`npm run sackgassen`) muss jedes Level wenigstens von Anfang an schaffen, sonst taugt er dort nichts. */
test.each(Object.keys(RATGEBER))('%s schafft der Löser ohne Umweg', { timeout: 30_000 }, (id) => {
  const { am, weg } = loese(new Welt(ladeLevel(id), daten));
  expect(am?.fertig, weg.join(' > ')).toBe(true);
  expect(weg.filter((s) => s.startsWith('UMWEG'))).toEqual([]);
});
