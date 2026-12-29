import { describe, expect, test } from 'vitest';
import griffe from '../daten/griffe.json';
import regeln from '../daten/regeln.json';
import { werteAus } from '../src/regeln/auswertung';
import type { Griffart } from '../src/regeln/typen';
import { ANFAENGER, FAHRIG, GEUEBT, Testhand } from './Testhand';

const SAATEN = [1, 2, 3, 4, 5, 6];
/**
 * So viele Stücke holt eine geübte und eine Anfängerhand mindestens. Schleichen dauert je Stück länger,
 * beim Leuchten gibt Muffin das Tempo vor.
 */
const MINDEST: Partial<Record<Griffart, [number, number]>> = { schleichen: [10, 4], leuchten: [13, 9] };

describe.each(griffe as Griffart[])('%s', (art) => {
  test.each(SAATEN)('eine geübte Hand kommt weit, es wird knifflig (Saat %i)', (saat) => {
    const { runde } = new Testhand(art, GEUEBT, saat).spiele();
    expect(runde.stuecke).toBeGreaterThanOrEqual(MINDEST[art]?.[0] ?? 20);
    expect(runde.schwierigkeit).toBeGreaterThan(0.3);
    expect(werteAus(runde).quote).toBeGreaterThan(0.7);
  });

  test.each(SAATEN)('eine Anfängerhand hat Erfolg und sitzt nicht dauernd im Licht (Saat %i)', (saat) => {
    const hand = new Testhand(art, ANFAENGER, saat).spiele();
    expect(hand.runde.stuecke).toBeGreaterThanOrEqual(MINDEST[art]?.[1] ?? 10);
    expect(hand.zaehle('licht_an')).toBeLessThanOrEqual(4);
  });

  test('eine fahrige Hand macht das Licht an, und es geht jedes Mal weiter', () => {
    const hand = new Testhand(art, FAHRIG, 3).spiele();
    expect(hand.zaehle('licht_an')).toBeGreaterThan(0);
    expect(hand.zaehle('licht_an') - hand.zaehle('licht_aus')).toBeLessThanOrEqual(1);
    expect(hand.runde.schwierigkeit).toBeLessThan(0.5);
  });

  test('wer der Reihe nach bringt, was gewünscht ist, hört kaum ein Fiepen', () => {
    for (const kann of [GEUEBT, ANFAENGER]) {
      for (const saat of SAATEN) expect(new Testhand(art, kann, saat).spiele().runde.gefiept).toBeLessThanOrEqual(1);
    }
  });

  test('Können macht mehr Punkte, wildes Klicken nicht', () => {
    const summe = (kann: typeof GEUEBT): number => SAATEN.reduce((s, saat) => s + new Testhand(art, kann, saat).spiele().runde.punkte, 0);
    expect(summe(GEUEBT)).toBeGreaterThan(summe(ANFAENGER));
    expect(summe(GEUEBT)).toBeGreaterThan(summe(FAHRIG));
  });

  test('dieselbe Saat gibt dieselbe Runde, sie dauert genau eine Minute', () => {
    const [a, b] = [0, 1].map(() => new Testhand(art, GEUEBT, 9).spiele());
    expect(a.runde.punkte).toBe(b.runde.punkte);
    expect(a.runde.zeit).toBeGreaterThanOrEqual(regeln.rundeMs);
    expect(a.runde.zeit).toBeLessThan(regeln.rundeMs + 20);
    expect(a.zaehle('ende')).toBe(1);
  });
});
