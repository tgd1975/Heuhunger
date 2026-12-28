import { describe, expect, test } from 'vitest';
import { LEVEL } from '../src/leveldaten';
import { Karte } from '../src/welt/Karte';
import { WERTE } from '../src/welt/werte';
import { neueWelt } from './hilfen';
import { Wegweiser } from './Wegweiser';

describe.each(LEVEL.map((l, i) => [i + 1, l] as const))('Level %i', (_, level) => {
  test.each(['muffin', 'brownie'] as const)('%s kommt von jeder Fläche auf jede andere, nirgends ist man gefangen', (wer) => {
    const weg = new Wegweiser(new Karte(level), wer);
    const start = weg.unter(new Karte(level).start(wer).x, new Karte(level).start(wer).y)!;
    const fest = weg.flaechen.filter((f) => f !== start && !weg.naechster(f, start)).map((f) => `von ${f.zeile}/${f.von / 8} kommt man nicht weg`);
    const zu = weg.flaechen.filter((f) => f !== start && !weg.naechster(start, f)).map((f) => `${f.zeile}/${f.von / 8} ist nicht zu erreichen`);
    expect([...fest, ...zu]).toEqual([]);
  });
});

/** Größte Gruppe voller Blasen, die einander berühren und so als Kette platzen. */
function groessteGruppe(blasen: { x: number; y: number; r: number }[]): number {
  let groesste = 0;
  for (const start of blasen) {
    const gruppe = new Set([start]);
    for (const a of gruppe) for (const b of blasen) if (Math.hypot(a.x - b.x, a.y - b.y) <= (a.r + b.r) * WERTE.kette.reichweite) gruppe.add(b);
    groesste = Math.max(groesste, gruppe.size);
  }
  return groesste;
}

const OHNE_GROSSE = LEVEL.map((l, i) => [i + 1, l] as const).filter(([nr, l]) => nr > 2 && !/[KO]/.test(l.karte.join('')));

test.each(OHNE_GROSSE)('Level %i: Die Strömung bringt drei Gefangene zusammen, bevor der erste ausbricht', (_, level) => {
  const welt = neueWelt(level, ['muffin']);
  welt.figuren[0].setze('draussen');
  welt.ablauf.schritt = () => {};
  welt.nachschub.schritt = () => {};
  for (const g of [...welt.gegner]) welt.bad.packeEin(g);
  let beste = 0;
  for (let i = 0; i < (level.gefangenZeit ?? WERTE.gefangen.zeit) - 60; i++) {
    welt.schritt({});
    beste = Math.max(beste, groessteGruppe(welt.bad.blasen));
  }
  expect(beste).toBeGreaterThanOrEqual(3);
});
