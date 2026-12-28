import { describe, expect, test } from 'vitest';
import bisher from './regen-bisher.json';
import { LEVEL } from '../src/leveldaten';
import { regenliste, ARTEN } from './regenliste';

// Der Regen der Tage aus der Probe, festgehalten vor Stufe 4. Gleiche Saat, gleicher Regen: Wer hier etwas verschiebt,
// macht alte Bestleistungen unvergleichbar (E-6). Die Liste wird deshalb nie nachgezogen.
describe.each(Object.keys(bisher))('%s', (id) => {
  test.each(ARTEN)('%s: es fällt auf den Schritt genau dasselbe wie vor Stufe 4', (art) => {
    const level = LEVEL.find((l) => l.id === id)!;
    expect(regenliste(level, art)).toEqual((bisher as Record<string, Record<string, string[]>>)[id][art]);
  });
});
