import { expect, test } from 'vitest';
import type { Leveldaten } from '../src/welt/typen';
import { mitteX } from '../src/welt/geometrie';
import { Spieler } from './Spieler';

/** Wer erwischt wird, muss das Level danach immer noch schaffen können. */

test('1-3 Fällt Muffin mit dem Salatblatt ins Wasser, liegt es wieder am alten Platz', () => {
  const s = new Spieler('1-3');
  const platz = s.welt.funde.find((f) => f.art === 'blatt')!.x;
  s.duldet = 1;
  s.bis((w) => w.erwischt === 1, ['rechts']);
  s.bis((w) => w.figur.gefangen === 0);
  const blaetter = s.welt.funde.filter((f) => f.art === 'blatt' && !f.weg);
  expect(blaetter.map((f) => f.x)).toEqual([platz]);
  s.geh(26).sinn().geh(31).spring('rechts').geh(36).spring('rechts').geh(41).spring('rechts').geh(46);
});

test('1-3 Auch ein unterwegs abgeworfenes Blatt kommt zurück', () => {
  const s = new Spieler('1-3');
  s.duldet = 1;
  s.geh(26).spring();
  s.bis((w) => w.erwischt === 1, ['rechts']);
  s.bis((w) => w.figur.gefangen === 0).geh(26);
});

test('3-3 Hat der Saugroboter den Köder gefressen, gibt es neuen', () => {
  const s = new Spieler('3-3');
  s.als('brownie').geh(11.2);
  s.bis((w) => w.roboter[0].saugt > 0, [], 30).warte(9);
  const heu = s.welt.brocken.filter((b) => b.art === 'altheu' && !b.weg);
  expect(heu).toHaveLength(1);
  expect(mitteX(heu[0]) / 16).toBeCloseTo(9.5, 0);
});

test('4-1 Ein leeres Boot treibt ans Ufer zurück', () => {
  const s = new Spieler('4-1');
  s.duldet = 1;
  s.als('brownie').geh(8.4).maennchen();
  const boot = s.welt.brocken.find((b) => b.art === 'paprika')!;
  s.bis(() => boot.aufBoden).links('paprika').friss(1).bis(() => boot.schwimmt, ['rechts']).geh(12);
  const ufer = boot.x;
  s.geh(20, { springt: true, hoechstens: 20 }).spring('links');
  s.bis((w) => w.erwischt === 1, ['links']);
  s.bis(() => Math.abs(boot.x - ufer) < 2, [], 20);
});

test('4-1 Muffin kann allein übersetzen', () => {
  const s = new Spieler('4-1');
  s.als('brownie').geh(8.4).maennchen();
  const boot = s.welt.brocken.find((b) => b.art === 'paprika')!;
  s.bis(() => boot.aufBoden).links('paprika').friss(1).bis(() => boot.schwimmt, ['rechts']).geh(8);
  s.als('muffin').geh(35, { springt: true, hoechstens: 30 });
});

test('Eine an die Wand gerollte Gurke prallt zurück', () => {
  const karte = ['#..............#', '#....G.B.......#', '################'];
  const s = new Spieler({ id: 'probe', welt: 'auslauf', figuren: ['brownie'], mut: 20, karte } as Leveldaten);
  const gurke = s.welt.brocken[0];
  s.halte(['links'], 0.4).warte(3);
  expect(gurke.x).toBeGreaterThan(60);
});
