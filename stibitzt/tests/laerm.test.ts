import { expect, test } from 'vitest';
import regeln from '../daten/regeln.json';
import { Runde } from '../src/regeln/Runde';
import type { Schnappen } from '../src/regeln/Schnappen';
import { wuerfel } from './Testhand';

const DANEBEN = { x: 160, y: 5 };

function klicke(runde: Runde, mal: number): string[] {
  for (let i = 0; i < mal; i++) runde.druecke(DANEBEN);
  return runde.nimmEreignisse().map((e) => e.art);
}

test('beim dritten Klirren geht das Licht an, dann zählt kein Klick mehr', () => {
  const runde = new Runde('schnappen', wuerfel(1));
  expect(klicke(runde, 2)).toEqual(['klirr', 'klirr']);
  expect(klicke(runde, 5)).toEqual(['klirr', 'licht_an']);
  expect(runde.geklirrt).toBe(3);
});

test('nach dem Licht ist es wieder still und dunkel, die Uhr ist weitergelaufen', () => {
  const runde = new Runde('schnappen', wuerfel(1));
  klicke(runde, 3);
  runde.schritt(regeln.laerm.lichtMs - 1);
  expect(runde.nimmEreignisse()).toEqual([]);
  runde.schritt(1);
  expect(runde.nimmEreignisse()).toEqual([{ art: 'licht_aus' }]);
  expect(runde.laerm).toBe(0);
  expect(runde.zeit).toBe(regeln.laerm.lichtMs);
});

test('die Beute bleibt, auch wenn es klirrt', () => {
  const runde = new Runde('schnappen', wuerfel(1));
  runde.schritt(regeln.schnappen.ersterMs);
  const { x, y } = (runde.griff as Schnappen).ziel!;
  runde.druecke({ x, y });
  const { punkte } = runde;
  expect(punkte).toBeGreaterThan(0);
  klicke(runde, 3);
  expect(runde.punkte).toBe(punkte);
  expect(runde.serie).toBe(0);
});

test('die Schwierigkeit bleibt zwischen 0 und 1 und nimmt etwas von der letzten Runde mit', () => {
  const runde = new Runde('schnappen', wuerfel(1), 1);
  expect(runde.schwierigkeit).toBeCloseTo(regeln.schwierigkeit.mitnehmen);
  for (let i = 0; i < 40; i++) runde.verpasst(DANEBEN);
  expect(runde.schwierigkeit).toBe(0);
  for (let i = 0; i < 80; i++) runde.gelungen(DANEBEN, 500, 1);
  expect(runde.schwierigkeit).toBe(1);
});
