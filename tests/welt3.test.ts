import { expect, test } from 'vitest';
import { mitteX } from '../src/welt/geometrie';
import { geschafft, Spieler } from './Spieler';

const ruhig = (s: Spieler): Spieler => s.bis((w) => w.gefahren.phase === 'aktiv').bis((w) => w.gefahren.phase === 'ruhe');

test('3-1 Das große Parkett', () => {
  const s = new Spieler('3-1');
  s.als('brownie').geh(11);
  ruhig(s).geh(15.4).maennchen();
  s.bis((w) => w.brocken[0].aufBoden).geh(12);
  s.als('muffin').geh(8).geh(14, { hoechstens: 5 });
  s.bis(() => s.an('a'), ['rechts'], 40);
  ruhig(s).spring('rechts').geh(86);
  s.als('brownie').geh(11);
  ruhig(s).geh(26);
  ruhig(s).spring().geh(27.5).spring('rechts').geh(29).spring('rechts').geh(31).geh(38);
  for (const halt of [51]) ruhig(s).geh(halt);
  ruhig(s).geh(65);
  ruhig(s).spring().geh(66).spring('rechts').geh(68).geh(85, { springt: true });
  ruhig(s).geh(87).als('muffin').geh(87).spring().spring('rechts').geh(94);
  s.als('brownie').geh(90, { springt: true }).geh(94);
  geschafft(s);
});

test('3-2 Die Rutsche', () => {
  const s = new Spieler('3-2');
  s.als('brownie').geh(15, { springt: true }).geh(12.5, { springt: true }).geh(8).als('muffin').geh(9.5);
  s.pfeif().warte(0.5).geh(20, { hoechstens: 30 });
  s.bis((w) => mitteX(w.brocken.find((b) => b.art === 'suesskartoffel')!) > 25 * 16, ['rechts']);
  s.als('brownie').geh(24.2, { springt: true }).als('muffin').geh(24.2, { springt: true }).als('brownie').halte(['hoch'], 0.3);
  s.tick(['hoch'], ['wechsel']);
  s.spring().spring('rechts').geh(26.8).spring('rechts').geh(36.4);
  s.bis((w) => w.brocken.some((b) => b.steckt), ['links'], 3);
  s.geh(37);
  s.als('brownie').warte(0.2).geh(24).spring('rechts').geh(24.6).spring('rechts').geh(37);
  s.geh(47).als('muffin').geh(47).geh(54, { mit: ['runter'] });
  s.geh(56).geh(61, { mit: ['runter'], egal: true, hoechstens: 5 }).geh(56, { mit: ['runter'] }).geh(67, { springt: true });
  s.als('brownie').geh(67, { springt: true });
  geschafft(s);
});

test('3-2 Brownie kommt allein nicht hinauf', () => {
  const s = new Spieler('3-2');
  s.als('brownie');
  expect(() => s.geh(30, { springt: true })).toThrow();
});

test('3-3 Der Saugroboter', () => {
  const s = new Spieler('3-3');
  s.als('brownie').geh(8.6).spring().geh(8.9).spring('links').geh(6);
  s.als('muffin').geh(6, { springt: true }).als('brownie').geh(4).geh(7, { springt: true }).geh(11.2);
  s.bis((w) => w.brocken[0].aufBoden && w.brocken[0].y > 128, [], 3);
  s.als('muffin').geh(10.5);
  s.bis((w) => w.roboter[0].saugt > 0, [], 30).spring('rechts').geh(45.5);
  s.bis((w) => !w.roboter[0].an, ['runter', 'rechts'], 4).geh(45.5, { mit: ['runter'] });
  s.als('brownie').geh(44.5).spring().geh(44).spring('links').geh(41.5).geh(43.4).geh(45.6);
  s.als('muffin').geh(45.4).spring().spring('rechts').geh(60, { springt: true });
  s.als('brownie').geh(60.6, { springt: true }).als('muffin').geh(60.4).spring().spring('rechts').geh(63).spring('rechts');
  s.als('muffin').geh(73, { springt: true });
  s.als('brownie').geh(63, { springt: true }).geh(65.5, { springt: true }).geh(73, { springt: true });
  geschafft(s);
});

test('3-3 Ohne Köder holt der Saugroboter Muffin ein', () => {
  const s = new Spieler('3-3');
  s.geh(10.5, { springt: true });
  s.bis((w) => w.roboter[0].x < 14 * 16 && w.roboter[0].richtung === 1).spring('rechts');
  expect(() => s.geh(45.5)).toThrow(/erwischt/);
});
