import { expect, test } from 'vitest';
import regeln from '../daten/regeln.json';
import { werteAus } from '../src/regeln/auswertung';
import { Runde } from '../src/regeln/Runde';
import { bis, spiele, stufe, wuerfel, zaehle } from './hilfen';

test('kommt in jeder Runde vor, aber nicht gleich und nicht dauernd', () => {
  let runden = 0;
  for (let saat = 1; saat <= 20; saat++) {
    const { ereignisse } = spiele('mit', { reaktionMs: () => 600 }, saat);
    const gaeste = ereignisse.flatMap((e) => (e.art === 'auftauchen' ? [e.gast] : []));
    const roboter = gaeste.filter((g) => g.wer === 'roboter');
    if (roboter.length) runden++;
    expect(roboter.length / gaeste.length).toBeLessThan(0.35);
    expect(gaeste.slice(0, 3).some((g) => g.wer === 'roboter')).toBe(false);
  }
  expect(runden).toBeGreaterThanOrEqual(18);
});

test('in Ruhe gelassen kostet er nichts', () => {
  const { runde, ereignisse } = spiele('mit', { reaktionMs: () => 600 }, 2);
  expect(ereignisse.some((e) => e.art === 'auftauchen' && e.gast.wer === 'roboter')).toBe(true);
  expect(zaehle(ereignisse, 'verpasst')).toBe(0);
  expect(werteAus(runde).quote).toBe(1);
});

test('gefüttert saugt er: kleiner Abzug, die Serie bleibt, unter null geht es nie', () => {
  const runde = new Runde(stufe('mit'), wuerfel(2));
  const gibRoboter = (): void => {
    bis(runde, () => runde.gaeste.some((g) => g.wer === 'roboter' && g.phase === 'da'));
    runde.druecke(runde.gaeste.find((g) => g.wer === 'roboter')!.taste);
  };
  gibRoboter();
  expect(runde.gesaugt).toBe(1);
  expect(runde.punkte).toBe(0);
  runde.punkte = 500;
  runde.serie = 4;
  gibRoboter();
  expect(runde.punkte).toBe(500 - regeln.punkte.roboterAbzug);
  expect(werteAus(runde).quote).toBe(0);
});
