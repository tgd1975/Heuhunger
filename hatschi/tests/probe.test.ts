import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { LEVEL } from '../src/leveldaten';
import type { Eingaben } from '../src/welt/typen';
import { zufallAus } from '../../gemeinsam/zufall';
import { druck, neueWelt, tipp } from './hilfen';

const DATEI = new URL('./probe.json', import.meta.url);

/** Spielt mit wilden, aber immer gleichen Eingaben und zählt alles zusammen, was sich bewegt. */
function fingerabdruck(nr: number, saat: number): number {
  const welt = neueWelt(LEVEL[nr], ['muffin', 'brownie'], saat);
  const z = zufallAus(saat * 31 + nr);
  let e: Eingaben = {};
  let summe = 0;
  for (let i = 0; i < 2400; i++) {
    if (i % 8 === 0) e = Object.fromEntries((['muffin', 'brownie'] as const).map((w) => [w, tipp(...(['links', 'rechts', 'runter', 'sprung', 'niesen'] as const).filter((_, n) => z() < [0.35, 0.35, 0.15, 0.6, 0.4][n]))]));
    if (i % 8 === 1) e = Object.fromEntries(Object.entries(e).map(([w, x]) => [w, { ...x, neu: druck().neu }]));
    welt.schritt(e);
    for (const k of [...welt.figuren, ...welt.gegner, ...welt.bad.blasen, ...welt.beute.futter]) summe = (summe * 31 + Math.round(k.x * 100) * 7 + Math.round(k.y * 100)) % 1_000_000_007;
  }
  return summe;
}

test('die ersten drei Level fühlen sich an wie in der Probe: gleiche Eingaben, gleiche Bewegung', () => {
  const jetzt = [0, 1, 2].map((nr) => [1, 2, 3].map((saat) => fingerabdruck(nr, saat)));
  if (!existsSync(DATEI)) writeFileSync(DATEI, `${JSON.stringify(jetzt)}\n`);
  expect(jetzt).toEqual(JSON.parse(readFileSync(DATEI, 'utf8')));
});
