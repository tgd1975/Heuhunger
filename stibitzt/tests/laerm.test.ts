import { describe, expect, test } from 'vitest';
import regeln from '../daten/regeln.json';
import tragen from '../daten/arten/tragen.json';
import schnappen from '../daten/arten/schnappen.json';
import { Runde } from '../src/regeln/Runde';
import type { Schnappen } from '../src/regeln/Schnappen';
import type { Tragen } from '../src/regeln/Tragen';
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
  runde.schritt(schnappen.ersterMs);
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

describe('mitten im Tragen', () => {
  function traegt(): { runde: Runde; griff: Tragen } {
    const runde = new Runde('tragen', wuerfel(1));
    const griff = runde.griff as Tragen;
    const { x, y } = griff.stuecke[0];
    runde.druecke({ x, y });
    expect(griff.getragen).toBeDefined();
    runde.nimmEreignisse();
    return { runde, griff };
  }

  test('Pause: Das Stück liegt wieder am Platz, das späte Loslassen macht keinen Lärm', () => {
    const { runde, griff } = traegt();
    griff.unterbrich();
    runde.lasse({ x: 160, y: 150 });
    expect(griff.getragen).toBeUndefined();
    expect(griff.stuecke).toHaveLength(tragen.stuecke);
    expect(runde.nimmEreignisse()).toEqual([]);
  });

  test('Licht an: Was man trägt, ist weg aus der Pfote', () => {
    const { runde, griff } = traegt();
    for (let i = 0; i < regeln.laerm.grenze; i++) runde.klirre(DANEBEN);
    expect(griff.getragen).toBeUndefined();
    runde.lasse({ x: 160, y: 150 });
    expect(runde.geklirrt).toBe(regeln.laerm.grenze);
  });

  test('Rundenende: Danach zählt nichts mehr', () => {
    const { runde, griff } = traegt();
    runde.schritt(regeln.rundeMs);
    expect(griff.getragen).toBeUndefined();
    runde.lasse(griff.schuesseln[0]);
    expect(runde.punkte).toBe(0);
    expect(runde.nimmEreignisse()).toEqual([{ art: 'ende' }]);
  });
});
