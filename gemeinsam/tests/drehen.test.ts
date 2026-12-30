import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import texte from '../daten/drehen.json';
import schrift from '../daten/schrift.json';
import { schriftform, textbreite } from '../schrift/schrift';

const spiel = { events: { emit: vi.fn() }, pause: vi.fn(), resume: vi.fn() };

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
});
afterEach(() => void vi.unstubAllGlobals());

test('angehalten wird einmal, weiter geht es erst ohne jeden Grund', async () => {
  const { halteAn, lassWeiter } = await import('../rahmen/anhalten');
  halteAn(spiel as never, 'hilfe');
  halteAn(spiel as never, 'hochkant');
  expect(spiel.pause).toHaveBeenCalledTimes(1);
  expect(spiel.events.emit.mock.calls).toEqual([['blur']]);
  lassWeiter(spiel as never, 'hilfe');
  expect(spiel.resume).not.toHaveBeenCalled();
  lassWeiter(spiel as never, 'hochkant');
  lassWeiter(spiel as never, 'hochkant');
  expect(spiel.resume).toHaveBeenCalledTimes(1);
  expect(spiel.events.emit.mock.calls).toEqual([['blur'], ['focus']]);
});

test('das Schild passt auch auf ein schmales Handy, jedes Zeichen gibt es', () => {
  const doppelt = [...texte.spruch, ...texte.sperre, texte.knopf, texte.zurueck];
  for (const z of [texte.titel, ...doppelt]) for (const c of schriftform(z)) expect(schrift.zeichen, c).toHaveProperty([c]);
  expect(textbreite(schriftform(texte.titel)) * 3).toBeLessThanOrEqual(320);
  for (const z of doppelt) expect(textbreite(schriftform(z)) * 2, z).toBeLessThanOrEqual(320 - 28);
});
