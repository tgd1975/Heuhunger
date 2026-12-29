import { describe, expect, test } from 'vitest';
import bisher from './regen-bisher.json';
import vorWochenende from './regen-bisher-4a.json';
import { LEVEL } from '../src/leveldaten';
import { besuchsliste, regenliste, ARTEN } from './regenliste';

// Der Regen der Tage aus der Probe, festgehalten vor Stufe 4. Gleiche Saat, gleicher Regen: Wer hier etwas verschiebt,
// macht alte Bestleistungen unvergleichbar (E-6). Die Liste wird deshalb nie nachgezogen.
describe.each(Object.keys(bisher))('%s', (id) => {
  test.each(ARTEN)('%s: es fällt auf den Schritt genau dasselbe wie vor Stufe 4', (art) => {
    const level = LEVEL.find((l) => l.id === id)!;
    expect(regenliste(level, art)).toEqual((bisher as Record<string, Record<string, string[]>>)[id][art]);
  });
});

// Dasselbe für die Tage aus Stufe 4a, samt den Störenfrieden, festgehalten vor dem Wochenende.
describe.each(Object.keys(vorWochenende))('%s', (id) => {
  test.each(ARTEN)('%s: Regen und Störenfriede kommen auf den Schritt genau wie vor dem Wochenende', (art) => {
    const level = LEVEL.find((l) => l.id === id)!;
    expect(besuchsliste(level, art)).toEqual((vorWochenende as Record<string, Record<string, string[]>>)[id][art]);
  });
});
